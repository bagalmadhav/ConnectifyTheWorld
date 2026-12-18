
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@chakra-ui/react";
import {
  IconUser,
  IconMail,
  IconLock,
  IconArrowRight,
  IconMailCheck,
} from "@tabler/icons-react";
import axios from "axios";
import { apiURL } from "../../recoil/atom";
import { useRecoilValue } from "recoil";

export default function Right() {
  const navigate = useNavigate();
  const toast = useToast();
  const url = useRecoilValue(apiURL);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationRequired, setVerificationRequired] =
    useState(false);

  async function registerUser(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!name.trim() || !email.trim() || !password) {
      toast({
        title: "Missing information",
        description: "Please fill in all fields.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${url}/api/register`,
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }
      );

      if (response.data?.success && response.data?.emailVerificationRequired) {
        setVerificationRequired(true);

        toast({
          title: "Verification email sent",
          description: "Please check your email to verify your account.",
          status: "success",
          duration: 5000,
          isClosable: true,
        });

        return;
      }

      if (response.data?.success) {
        toast({
          title: "Account created",
          description: "Your account was created successfully.",
          status: "success",
          duration: 3000,
          isClosable: true,
        });

        navigate("/", { replace: true });
      }
    } catch (error: unknown) {
      let message =
        "Unable to create your account. Please try again.";

      if (axios.isAxiosError(error)) {
        message =
          error.response?.data?.message || message;
      }

      toast({
        title: "Registration failed",
        description: message,
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }

  // Show verification message after successful registration.
  if (verificationRequired) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#151b2e] p-7 sm:p-9 shadow-2xl shadow-black/30">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
          <IconMailCheck size={34} />
        </div>

        <div className="text-center">
          <p className="text-xs font-bold tracking-[3px] text-indigo-300">
            ONE LAST STEP
          </p>

          <h2 className="mt-4 text-3xl font-extrabold text-white">
            Verify your email
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-400">
            Your Connectify account has been created.
            We've sent a verification link to:
          </p>

          <p className="mt-3 break-all font-semibold text-indigo-300">
            {email.trim().toLowerCase()}
          </p>

          <p className="mt-5 text-sm leading-7 text-slate-400">
            Open your inbox and click the verification
            link to activate your account.
            Check your Spam folder if you cannot find it.
          </p>

          <button
            type="button"
            onClick={() => navigate("/", { replace: true })}
            className="mt-8 w-full rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 py-4 text-sm font-bold text-white transition hover:brightness-110"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-[#151b2e] p-7 sm:p-9 shadow-2xl shadow-black/30">
      <div className="mb-8">
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
          <IconUser size={23} />
        </div>

        <p className="text-xs font-bold tracking-[3px] text-indigo-300">
          GET STARTED
        </p>

        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
          Create your account
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Join Connectify and stay connected with your team.
        </p>
      </div>

      <form onSubmit={registerUser} className="space-y-5">
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-300">
            Full name
          </label>

          <div className="flex items-center rounded-xl border border-slate-700 bg-[#0d1221] px-3 focus-within:border-indigo-500">
            <IconUser size={18} className="text-slate-500" />

            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-300">
            Email address
          </label>

          <div className="flex items-center rounded-xl border border-slate-700 bg-[#0d1221] px-3 focus-within:border-indigo-500">
            <IconMail size={18} className="text-slate-500" />

            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-300">
            Password
          </label>

          <div className="flex items-center rounded-xl border border-slate-700 bg-[#0d1221] px-3 focus-within:border-indigo-500">
            <IconLock size={18} className="text-slate-500" />

            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              className="w-full bg-transparent px-3 py-4 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create Account"}

          {!loading && (
            <IconArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-1"
            />
          )}
        </button>
      </form>

      <div className="mt-7 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="font-bold text-indigo-400 hover:text-indigo-300"
        >
          Sign in
        </button>
      </div>

      <div className="mt-7 border-t border-white/10 pt-5 text-center text-xs text-slate-500">
        Your account is protected with secure authentication.
      </div>
    </div>
  );
}
