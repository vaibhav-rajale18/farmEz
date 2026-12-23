import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button, EmptyState } from '../components/ui/index.js';

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <EmptyState
        icon={ShieldAlert}
        title="Access restricted"
        description="Your account role does not have permission to view this page."
        action={
          <Link to="/dashboard">
            <Button>Return to overview</Button>
          </Link>
        }
        className="max-w-md w-full bg-white"
      />
    </div>
  );
}
