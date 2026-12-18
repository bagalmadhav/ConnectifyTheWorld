
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useRecoilValue, useSetRecoilState } from "recoil";
import { apiURL, logined, user } from "../../recoil/atom";
import {
  IconLock,
  IconEye,
  IconEyeOff,
  IconShieldCheck,
} from "@tabler/icons-react";

type PasswordInputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  toggleShow: () => void;
  placeholder: string;
  autoComplete: string;
};

function PasswordInput({
  label,
  value,
  onChange,
  show,
  toggleShow,
  placeholder,
  autoComplete,
}: PasswordInputProps) {
  return (
    <div>
      <label className="block text-sm font-medium mb-2">
        {label}
      </label>

      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={128}
          className="w-full border border-gray-300 rounded-lg px-4 py-3 pr-12 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="button"
          onClick={toggleShow}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <IconEyeOff size={19} /> : <IconEye size={19} />}
        </button>
      </div>
    </div>
  );
}

export default function Settings() {
  const api = useRecoilValue(apiURL);
  const setLogined = useSetRecoilState(logined);
  const setUser = useSetRecoilState(user);
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handlePasswordChange = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError(
        "New password must contain between 8 and 128 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        "New password must differ from your current password."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await axios.patch(
        `${api}/api/settings/password`,
        {
          currentPassword,
          newPassword,
        },
        {
          withCredentials: true,
        }
      );

      setMessage(
        response.data.message || "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      if (response.data.sessionRevoked === true) {
        // Clear the frontend authentication state.
        setLogined(false);
        setUser({
          name: "",
          email: "",
          _id: "",
        });

        // Return the user to the login page.
        navigate("/", {
          replace: true,
          state: {
            message: "Password changed successfully. Please log in using your new password.",
          },
        });
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to change password. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-gray-500 mt-1">
          Manage your account security and password.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
            <IconShieldCheck size={27} />
          </div>

          <div>
            <h3 className="text-lg font-semibold">
              Change Password
            </h3>
            <p className="text-sm text-gray-500">
              Keep your Connectify account secure.
            </p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex gap-3">
          <IconLock size={21} className="text-blue-700 shrink-0" />
          <p className="text-sm text-blue-800">
            Enter your current password to verify your identity before
            setting a new password.
          </p>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="space-y-5"
        >
          <PasswordInput
            label="Current Password"
            value={currentPassword}
            onChange={setCurrentPassword}
            show={showCurrent}
            toggleShow={() =>
              setShowCurrent((value) => !value)
            }
            placeholder="Enter current password"
            autoComplete="current-password"
          />

          <PasswordInput
            label="New Password"
            value={newPassword}
            onChange={setNewPassword}
            show={showNew}
            toggleShow={() =>
              setShowNew((value) => !value)
            }
            placeholder="Enter new password"
            autoComplete="new-password"
          />

          <PasswordInput
            label="Confirm New Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            show={showConfirm}
            toggleShow={() =>
              setShowConfirm((value) => !value)
            }
            placeholder="Confirm new password"
            autoComplete="new-password"
          />

          <p className="text-xs text-gray-500">
            Your new password must contain at least 8 characters
            and cannot exceed 128 characters.
          </p>

          {message && (
            <p className="text-sm text-green-600">
              {message}
            </p>
          )}

          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
