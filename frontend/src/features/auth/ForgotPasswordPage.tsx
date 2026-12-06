import { useId, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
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
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/schemas/auth';

const ForgotPasswordPage = () => {
  const [submitted, setSubmitted] = useState(false);
  const emailErrorId = useId();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    const response = await AuthAPI.forgotPassword({ email: values.email });
    toast.success(response.message);
    setSubmitted(true);
  };

  const forgotPasswordAction = useAsyncAction({
    action: () => submitWithValidation(handleSubmit, onSubmit),
  });

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <h1 className="text-2xl font-bold text-[var(--tp-text)]">Reset your password</h1>
        <p className="mt-1 text-sm text-[var(--tp-subtext)]">
          Enter your verified account email and we will send a reset link.
        </p>

        {submitted ? (
          <div role="status" className="mt-6 space-y-4 rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4 text-sm text-[var(--tp-text)]">
            <p>If an account matches that email, a password reset link is on the way.</p>
            <Link to="/login" className="inline-block font-semibold text-[var(--tp-accent)] hover:underline">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              forgotPasswordAction.run();
            }}
            className="mt-6"
          >
            <InputContainer
              htmlFor="forgot-email"
              label="Email"
              required
              errorMessage={errors.email?.message}
              errorId={emailErrorId}
            >
              <Input
                id="forgot-email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                required
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? emailErrorId : undefined}
                placeholder="driver@example.com"
                {...register('email')}
              />
            </InputContainer>

            <LoadingButton
              type="submit"
              status={forgotPasswordAction.status}
              variant="primary"
              size="lg"
              className="w-full"
              pendingLabel="Sending link..."
              successLabel="Link sent"
              errorLabel="Try again"
            >
              Send Reset Link
            </LoadingButton>
          </form>
        )}
      </Card>
    </div>
  );
};

export default ForgotPasswordPage;

