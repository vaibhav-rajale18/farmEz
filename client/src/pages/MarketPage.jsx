import { ShoppingBasket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState } from '../components/ui/index.js';

export function MarketPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Marketplace
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Direct produce listings, bidding, and mandi price intelligence.
        </p>
      </div>

      <EmptyState
        icon={ShoppingBasket}
        title="Marketplace module coming next"
        description="The FarmEZ foundation, authentication, RBAC, and UI kit are ready. Build crop listings, orders, and AI advisory directly inside this shell."
        action={
          <Link to="/dashboard">
            <Button variant="secondary">Back to overview</Button>
          </Link>
        }
      />
    </div>
  );
}
