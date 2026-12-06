import { useId, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthAPI } from '@/api/routes/AuthAPI';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import InputContainer from '@/components/ui/InputContainer';
import {
  LoadingButton,
  submitWithValidation,
  useAsyncAction,
} from '@/components/ui/loading-button';
import { useAuth } from '@/context/AuthContext';
import { loginSchema, type LoginFormValues } from '@/schemas/auth';
import { extractErrorMessage } from '@/utils/error';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const emailErrorId = useId();
  const passwordErrorId = useId();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
  });

  const redirectPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/';

  const onSubmit = async (values: LoginFormValues) => {
    try {
      setUnverifiedEmail(null);
      await login(values);
      toast.success('Welcome back to the pit lane!');
      navigate(redirectPath, { replace: true });
    } catch (error) {
      const message = extractErrorMessage(error);
      if (message.toLowerCase().includes('verify your email')) {
        setUnverifiedEmail(values.email);
      }
      throw error;
    }
  };

  const loginAction = useAsyncAction({
    action: () => submitWithValidation(handleSubmit, onSubmit),
  });

  const handleResendVerification = async () => {
    if (!unverifiedEmail) {
      return;
    }
    await AuthAPI.resendVerification({ email: unverifiedEmail });
    toast.success('Verification link sent. Please check your inbox.');
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <h1 className="text-2xl font-bold text-[var(--tp-text)]">Sign in to TypePitStop</h1>
        <p className="mt-1 text-sm text-[var(--tp-subtext)]">
          Save personal bests, test history, and race wins to your profile.
        </p>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            loginAction.run();
          }}
          className="mt-6"
        >
          <InputContainer
            htmlFor="login-email"
            label="Email"
            required
            errorMessage={errors.email?.message}
            errorId={emailErrorId}
          >
            <Input
              id="login-email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? emailErrorId : undefined}
              placeholder="driver@example.com"
              {...register('email')}
            />
          </InputContainer>

          <InputContainer
            htmlFor="login-password"
            label="Password"
            required
            errorMessage={errors.password?.message}
            errorId={passwordErrorId}
          >
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? passwordErrorId : undefined}
                className="pr-11"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-[var(--tp-subtext)] hover:text-[var(--tp-text)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </InputContainer>

          <div className="mb-5 flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[var(--tp-accent)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <LoadingButton
            type="submit"
            status={loginAction.status}
            variant="primary"
            size="lg"
            className="w-full"
            pendingLabel="Signing in..."
            successLabel="Signed in"
            errorLabel="Sign in failed"
          >
            Sign In
          </LoadingButton>
        </form>

        {unverifiedEmail && (
          <div className="mt-4 space-y-2 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3 text-xs">
            <p className="text-[var(--tp-text)]">Need a new verification link for {unverifiedEmail}?</p>
            <LoadingButton
              onAction={handleResendVerification}
              variant="secondary"
              size="sm"
              pendingLabel="Sending..."
              successLabel="Link sent"
              errorLabel="Try again"
            >
              Resend verification email
            </LoadingButton>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[var(--tp-subtext)]">
          New to TypePitStop?{' '}
          <Link to="/register" className="font-medium text-[var(--tp-accent)] hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
};

export default LoginPage;

