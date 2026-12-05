import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthAPI } from '@/api/routes/AuthAPI';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { extractErrorMessage } from '@/utils/error';

const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>(
    token ? 'verifying' : 'error',
  );
  const [message, setMessage] = useState<string>(
    token ? 'Verifying your email...' : 'Verification token is missing from the link.',
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    let isCancelled = false;
    void AuthAPI.verifyEmail({ token })
      .then((response) => {
        if (!isCancelled) {
          setStatus('success');
          setMessage(response.message);
        }
      })
      .catch((error) => {
        if (!isCancelled) {
          setStatus('error');
          setMessage(extractErrorMessage(error, 'Verification link is invalid or expired.'));
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [token]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12">
      <Card className="space-y-4 text-center">
        <h1 className="text-2xl font-bold text-[var(--tp-text)]">Email Verification</h1>
        <p
          role="status"
          className={`text-sm ${
            status === 'error' ? 'text-[var(--tp-error)]' : 'text-[var(--tp-subtext)]'
          }`}
        >
          {message}
        </p>
        {status !== 'verifying' && (
          <Link to="/login" className="inline-block">
            <Button>Go to Sign In</Button>
          </Link>
        )}
      </Card>
    </div>
  );
};

export default VerifyEmailPage;

