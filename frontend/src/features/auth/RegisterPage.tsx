import { useId, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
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
import { registerSchema, type RegisterFormValues } from '@/schemas/auth';

const RegisterPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const usernameErrorId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();
  const confirmErrorId = useId();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: RegisterFormValues) => {
    const response = await AuthAPI.register({
      username: values.username,
      email: values.email,
      password: values.password,
    });
    toast.success(response.message);
    setRegisteredEmail(values.email);
  };

  const registerAction = useAsyncAction({
    action: () => submitWithValidation(handleSubmit, onSubmit),
  });

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <h1 className="text-2xl font-bold text-[var(--tp-text)]">Create your account</h1>
        <p className="mt-1 text-sm text-[var(--tp-subtext)]">
          Track WPM trends, personal bests, and multiplayer race victories.
        </p>

        {registeredEmail ? (
          <div role="status" className="mt-6 space-y-4 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
            <p className="text-sm text-[var(--tp-text)]">
              We sent a verification email to <strong>{registeredEmail}</strong>. Click the link inside
              to activate your account.
            </p>
            <Link to="/login" className="inline-block text-sm font-semibold text-[var(--tp-accent)] hover:underline">
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              registerAction.run();
            }}
            className="mt-6"
          >
            <InputContainer
              htmlFor="register-username"
              label="Username"
              required
              helperText="3–24 characters (letters, numbers, underscores, hyphens)"
              errorMessage={errors.username?.message}
              errorId={usernameErrorId}
            >
              <Input
                id="register-username"
                type="text"
                autoComplete="nickname"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                required
                aria-invalid={Boolean(errors.username)}
                aria-describedby={errors.username ? usernameErrorId : undefined}
                placeholder="apex_typer"
                {...register('username')}
              />
            </InputContainer>

            <InputContainer
              htmlFor="register-email"
              label="Email"
              required
              errorMessage={errors.email?.message}
              errorId={emailErrorId}
            >
              <Input
                id="register-email"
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
              htmlFor="register-password"
              label="Password"
              required
              helperText="At least 8 characters"
              errorMessage={errors.password?.message}
              errorId={passwordErrorId}
            >
              <div className="relative">
                <Input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="next"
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

            <InputContainer
              htmlFor="register-confirm-password"
              label="Confirm password"
              required
              errorMessage={errors.confirmPassword?.message}
              errorId={confirmErrorId}
            >
              <Input
                id="register-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="done"
                required
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? confirmErrorId : undefined}
                {...register('confirmPassword')}
              />
            </InputContainer>

            <LoadingButton
              type="submit"
              status={registerAction.status}
              variant="primary"
              size="lg"
              className="mt-2 w-full"
              pendingLabel="Creating account..."
              successLabel="Account created"
              errorLabel="Try again"
            >
              Create Account
            </LoadingButton>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[var(--tp-subtext)]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[var(--tp-accent)] hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
};

export default RegisterPage;

