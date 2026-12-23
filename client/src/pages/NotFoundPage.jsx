import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button, EmptyState } from '../components/ui/index.js';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 p-6">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="We could not find the page you were looking for. It may have moved or does not exist."
        action={
          <Link to="/dashboard">
            <Button>Go to FarmEZ home</Button>
          </Link>
        }
        className="max-w-md w-full bg-white"
      />
    </div>
  );
}
