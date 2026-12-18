
import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
} from "@tabler/icons-react";
import axios from "axios";
import { useToast } from "@chakra-ui/react";
import { useSetRecoilState, useRecoilValue } from "recoil";

import { logined, apiURL } from "../../recoil/atom";

export default function LoginRight() {
  const navigate = useNavigate();
  const toast = useToast();

  const setLogined = useSetRecoilState(logined);
  const api = useRecoilValue(apiURL);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showResendOption, setShowResendOption] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  async function loginUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setShowResendOption(false);

    if (!email.trim() || !password) {
      toast({
        title: "Missing information",
        description: "Please enter your email and password.",
        status: "warning",
        duration: 2500,
        isClosable: true,
      });
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${api}/api/login`,
        {
          email: email.trim(),
          password,
        },
        {
          withCredentials: true,
        }
      );

      setLogined(true);

      toast({
        title: "Welcome to Connectify",
        description: "Login successful.",
        status: "success",
        duration: 2000,
        isClosable: true,
      });

      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      console.error("Login failed:", error);

      const isUnverifiedEmail =
        axios.isAxiosError(error) &&
        error.response?.status === 403 &&
        error.response?.data?.emailVerificationRequired === true;

      if (isUnverifiedEmail) {
        setShowResendOption(true);
      }

      const message = axios.isAxiosError(error)
        ? error.response?.data?.message ||
          "Unable to login. Check your credentials or server connection."
        : "Something went wrong. Please try again.";

      toast({
        title: "Login failed",
        description: message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }

  async function resendVerificationEmail() {
    if (!email.trim()) {
      toast({
        title: "Email required",
        description: "Please enter your email address first.",
        status: "warning",
        duration: 2500,
        isClosable: true,
      });
      return;
    }

    try {
      setResendLoading(true);

      const response = await axios.post(
        `${api}/api/resend-verification`,
        {
          email: email.trim(),
        }
      );

      toast({
        title: "Request processed",
        description: response.data.message,
        status: "success",
        duration: 5000,
        isClosable: true,
      });
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message ||
          "Unable to resend verification email. Please try again."
        : "Something went wrong. Please try again.";

      toast({
        title: "Request failed",
        description: message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="login-card">
      <div className="login-card-top">
        <div className="login-card-icon">
          <IconLock size={25} />
        </div>

        <span className="login-card-label">WELCOME BACK</span>
      </div>

      <h2>Sign in to Connectify</h2>

      <p className="login-card-description">
        Your conversations are waiting. Sign in to continue.
      </p>

      <form onSubmit={loginUser} className="login-form">
        <div className="login-input-group">
          <label htmlFor="login-email">Email address</label>

          <div className="login-input-wrapper">
            <IconMail size={19} />

            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setShowResendOption(false);
              }}
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="login-input-group">
          <label htmlFor="login-password">Password</label>

          <div className="login-input-wrapper">
            <IconLock size={19} />

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <IconEyeOff size={19} />
              ) : (
                <IconEye size={19} />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="login-submit-button"
          disabled={loading || resendLoading}
        >
          {loading ? "Signing in..." : "Sign In"}
          {!loading && <span>→</span>}
        </button>
      </form>

      {showResendOption && (
        <div className="mt-4 p-4 rounded-lg border border-blue-200 bg-blue-50">
          <p className="text-sm text-blue-800 mb-3">
            Your email address is not verified yet. Request a new
            verification link to activate your account.
          </p>

          <button
            type="button"
            onClick={resendVerificationEmail}
            disabled={resendLoading || !email.trim()}
            className="w-full rounded-lg bg-blue-600 text-white px-4 py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {resendLoading
              ? "Sending verification email..."
              : "Resend Verification Email"}
          </button>
        </div>
      )}

      <div className="login-signup-prompt">
        Don't have an account?
        <button type="button" onClick={() => navigate("/register")}>
          Create account
        </button>
      </div>

      <div className="login-security-note">
        <IconLock size={14} />
        Your account is protected with secure authentication.
      </div>
    </div>
  );
}
