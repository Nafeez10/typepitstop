import { useId, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/schemas/auth';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';
  const [showPassword, setShowPassword] = useState(false);
  const passwordErrorId = useId();
  const confirmErrorId = useId();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    const response = await AuthAPI.resetPassword({
      token,
      newPassword: values.newPassword,
    });
    toast.success(response.message);
    navigate('/login');
  };

  const resetPasswordAction = useAsyncAction({
    action: () => submitWithValidation(handleSubmit, onSubmit),
  });

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <h1 className="text-2xl font-bold text-[var(--tp-text)]">Choose a new password</h1>

        {!token ? (
          <div className="mt-4 space-y-3 text-sm text-[var(--tp-error)]">
            <p>Missing password reset token. Please request a new reset email.</p>
            <Link to="/forgot-password" className="inline-block text-[var(--tp-accent)] hover:underline">
              Request new link
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              resetPasswordAction.run();
            }}
            className="mt-6"
          >
            <InputContainer
              htmlFor="reset-password"
              label="New password"
              required
              helperText="At least 8 characters"
              errorMessage={errors.newPassword?.message}
              errorId={passwordErrorId}
            >
              <div className="relative">
                <Input
                  id="reset-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="next"
                  required
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={errors.newPassword ? passwordErrorId : undefined}
                  className="pr-11"
                  {...register('newPassword')}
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
              htmlFor="reset-confirm-password"
              label="Confirm new password"
              required
              errorMessage={errors.confirmPassword?.message}
              errorId={confirmErrorId}
            >
              <Input
                id="reset-confirm-password"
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
              status={resetPasswordAction.status}
              variant="primary"
              size="lg"
              className="w-full"
              pendingLabel="Updating password..."
              successLabel="Password updated"
              errorLabel="Try again"
            >
              Update Password
            </LoadingButton>
          </form>
        )}
      </Card>
    </div>
  );
};

export default ResetPasswordPage;

