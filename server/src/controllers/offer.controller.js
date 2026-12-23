import crypto from 'node:crypto';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { Deal } from '../models/Deal.js';
import { Offer } from '../models/Offer.js';
import { ProduceListing } from '../models/ProduceListing.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runWithTransactionFallback } from '../utils/withTransaction.js';

const generateDealNumber = () => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DLM-${datePart}-${rand}`;
};

const formatOffer = (doc) => {
  if (!doc) return null;
  const { _id, listing, buyer, farmer, dealRef, ...rest } = doc;
  return {
    id: _id.toString(),
    ...rest,
    dealRef: dealRef ? dealRef.toString() : null,
    listing:
      listing && typeof listing === 'object' && listing._id
        ? {
            id: listing._id.toString(),
            cropName: listing.cropName,
            variety: listing.variety,
            unit: listing.unit,
            expectedPricePerUnit: listing.expectedPricePerUnit,
            availableQty: listing.availableQty,
            grade: listing.grade,
            status: listing.status,
            location: listing.location,
          }
        : listing,
    buyer:
      buyer && typeof buyer === 'object' && buyer._id
        ? { id: buyer._id.toString(), name: buyer.name, phone: buyer.phone, location: buyer.location }
        : buyer,
    farmer:
      farmer && typeof farmer === 'object' && farmer._id
        ? { id: farmer._id.toString(), name: farmer.name, phone: farmer.phone, location: farmer.location }
        : farmer,
  };
};

export const createOffer = asyncHandler(async (req, res) => {
  const { listingId, offeredPricePerUnit, quantity, message } = req.body;

  const listing = await ProduceListing.findById(listingId);
  if (!listing) {
    throw new ApiError(404, 'Harvest listing not found', ERROR_CODES.NOT_FOUND);
  }

  if (listing.status !== 'active') {
    throw new ApiError(
      409,
      `This listing is currently ${listing.status} and cannot accept new offers`,
      ERROR_CODES.CONFLICT
    );
  }

  if (listing.farmer.toString() === req.user._id.toString()) {
    throw new ApiError(
      400,
      'You cannot submit an offer on your own harvest listing',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  if (quantity > listing.availableQty) {
    throw new ApiError(
      409,
      `Requested quantity exceeds available stock (${listing.availableQty} ${listing.unit})`,
      ERROR_CODES.INSUFFICIENT_STOCK
    );
  }

  const offer = await Offer.create({
    listing: listing._id,
    buyer: req.user._id,
    farmer: listing.farmer,
    offeredPricePerUnit,
    quantity,
    message,
    status: 'pending',
  });

  await offer.populate([
    { path: 'listing', select: 'cropName variety unit expectedPricePerUnit availableQty grade status location' },
    { path: 'buyer', select: 'name phone location' },
    { path: 'farmer', select: 'name phone location' },
  ]);

  res.status(201).json({
    success: true,
    data: {
      offer: formatOffer(offer.toObject()),
    },
  });
});

export const listOffers = asyncHandler(async (req, res) => {
  const { box, status } = req.query;

  const filter = box === 'sent' ? { buyer: req.user._id } : { farmer: req.user._id };
  if (status) filter.status = status;

  const offers = await Offer.find(filter)
    .populate('listing', 'cropName variety unit expectedPricePerUnit availableQty grade status location')
    .populate('buyer', 'name phone location')
    .populate('farmer', 'name phone location')
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      offers: offers.map(formatOffer),
    },
  });
});

export const respondToOffer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, counterPricePerUnit, counterNote } = req.body;
  const userId = req.user._id.toString();

  const result = await runWithTransactionFallback(async (session, inTx) => {
    const offerQuery = Offer.findById(id);
    if (session) offerQuery.session(session);
    const offer = await offerQuery;

    if (!offer) {
      throw new ApiError(404, 'Offer not found', ERROR_CODES.NOT_FOUND);
    }

    const isFarmer = offer.farmer.toString() === userId;
    const isBuyer = offer.buyer.toString() === userId;

    if (!isFarmer && !isBuyer) {
      throw new ApiError(
        403,
        'You are not a participant in this offer negotiation',
        ERROR_CODES.FORBIDDEN
      );
    }

    if (['accepted', 'rejected', 'cancelled'].includes(offer.status)) {
      throw new ApiError(
        409,
        `This offer is already ${offer.status}`,
        ERROR_CODES.INVALID_TRANSITION
      );
    }

    // Cancel: buyer can cancel pending or countered offer
    if (action === 'cancel') {
      if (!isBuyer) {
        throw new ApiError(403, 'Only the buyer can cancel an offer', ERROR_CODES.FORBIDDEN);
      }
      offer.status = 'cancelled';
      await offer.save(session ? { session } : {});
      return { offer, deal: null };
    }

    // Reject: farmer rejects pending; buyer can reject countered
    if (action === 'reject') {
      if (offer.status === 'pending' && !isFarmer) {
        throw new ApiError(403, 'Only the farmer can reject a pending offer', ERROR_CODES.FORBIDDEN);
      }
      if (offer.status === 'countered' && !isBuyer && !isFarmer) {
        throw new ApiError(403, 'Only a participant can reject this offer', ERROR_CODES.FORBIDDEN);
      }
      offer.status = 'rejected';
      await offer.save(session ? { session } : {});
      return { offer, deal: null };
    }

    // Counter: farmer counters a pending offer
    if (action === 'counter') {
      if (!isFarmer) {
        throw new ApiError(403, 'Only the farmer can send a counter offer', ERROR_CODES.FORBIDDEN);
      }
      if (offer.status !== 'pending') {
        throw new ApiError(
          409,
          'Only pending offers can be countered',
          ERROR_CODES.INVALID_TRANSITION
        );
      }
      offer.status = 'countered';
      offer.counterPricePerUnit = counterPricePerUnit;
      offer.counterNote = counterNote || '';
      await offer.save(session ? { session } : {});
      return { offer, deal: null };
    }

    // Accept: farmer accepts pending; buyer accepts countered
    if (action === 'accept') {
      if (offer.status === 'pending' && !isFarmer) {
        throw new ApiError(
          403,
          'Only the farmer can accept a pending offer',
          ERROR_CODES.FORBIDDEN
        );
      }
      if (offer.status === 'countered' && !isBuyer) {
        throw new ApiError(
          403,
          'Only the buyer can accept a counter offer',
          ERROR_CODES.FORBIDDEN
        );
      }

      const agreedPricePerUnit =
        offer.status === 'countered' && offer.counterPricePerUnit
          ? offer.counterPricePerUnit
          : offer.offeredPricePerUnit;

      // Atomically decrement availableQty if listing is still active and has sufficient quantity.
      const updatedListing = await ProduceListing.findOneAndUpdate(
        {
          _id: offer.listing,
          status: 'active',
          availableQty: { $gte: offer.quantity },
        },
        [
          {
            $set: {
              availableQty: {
                $round: [{ $subtract: ['$availableQty', offer.quantity] }, 2],
              },
              status: {
                $cond: [
                  { $lte: [{ $subtract: ['$availableQty', offer.quantity] }, 0] },
                  'sold',
                  'active',
                ],
              },
            },
          },
        ],
        { new: true, ...(session ? { session } : {}) }
      );

      if (!updatedListing) {
        const currentListing = await ProduceListing.findById(offer.listing)
          .select('availableQty unit status')
          .session(session || null)
          .lean();

        if (!currentListing || currentListing.status !== 'active') {
          offer.status = 'cancelled';
          await offer.save(session ? { session } : {});
          throw new ApiError(
            409,
            'This listing is no longer active. The offer has been cancelled.',
            ERROR_CODES.CONFLICT
          );
        }

        throw new ApiError(
          409,
          `Only ${currentListing.availableQty} ${currentListing.unit} remaining on this listing`,
          ERROR_CODES.INSUFFICIENT_STOCK
        );
      }

      try {
        const totalAmount = Math.round(agreedPricePerUnit * offer.quantity * 100) / 100;

        const [deal] = await Deal.create(
          [
            {
              dealNumber: generateDealNumber(),
              listing: updatedListing._id,
              offer: offer._id,
              farmer: offer.farmer,
              buyer: offer.buyer,
              cropName: updatedListing.cropName,
              quantity: offer.quantity,
              unit: updatedListing.unit,
              agreedPricePerUnit,
              totalAmount,
              status: 'confirmed',
            },
          ],
          session ? { session } : {}
        );

        offer.status = 'accepted';
        offer.dealRef = deal._id;
        await offer.save(session ? { session } : {});

        // Automatically reject any other pending offers whose quantity exceeds remaining availableQty.
        if (updatedListing.availableQty === 0) {
          await Offer.updateMany(
            {
              listing: updatedListing._id,
              _id: { $ne: offer._id },
              status: { $in: ['pending', 'countered'] },
            },
            { $set: { status: 'rejected', counterNote: 'Listing sold out.' } },
            session ? { session } : {}
          );
        }

        return { offer, deal };
      } catch (err) {
        if (!inTx) {
          await ProduceListing.updateOne(
            { _id: updatedListing._id },
            {
              $inc: { availableQty: offer.quantity },
              $set: { status: 'active' },
            }
          );
        }
        throw err;
      }
    }

    throw new ApiError(400, 'Unsupported offer action', ERROR_CODES.VALIDATION_ERROR);
  });

  await result.offer.populate([
    { path: 'listing', select: 'cropName variety unit expectedPricePerUnit availableQty grade status location' },
    { path: 'buyer', select: 'name phone location' },
    { path: 'farmer', select: 'name phone location' },
  ]);

  res.status(200).json({
    success: true,
    data: {
      offer: formatOffer(result.offer.toObject()),
      deal: result.deal ? result.deal.toJSON() : null,
    },
  });
});
