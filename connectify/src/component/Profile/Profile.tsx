
import { useEffect, useState } from "react";
import axios from "axios";
import { useRecoilState, useRecoilValue } from "recoil";
import { user, apiURL } from "../../recoil/atom";
import { IconUserCircle, IconEdit, IconCheck, IconX } from "@tabler/icons-react";

export default function Profile() {
  const [userState, setUserState] = useRecoilState(user);
  const api = useRecoilValue(apiURL);

  const [name, setName] = useState(userState.name || "");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setName(userState.name || "");
  }, [userState.name]);

  const handleSave = async () => {
    setMessage("");
    setError("");

    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.patch(
        `${api}/api/profile`,
        { name: name.trim() },
        { withCredentials: true }
      );

      setUserState((current) => ({
        ...current,
        ...response.data.user,
      }));

      setEditing(false);
      setMessage("Profile updated successfully.");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Unable to update profile."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setName(userState.name || "");
    setEditing(false);
    setMessage("");
    setError("");
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold">My Profile</h2>
        <p className="text-gray-500 mt-1">
          View and manage your Connectify account information.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
            <IconUserCircle size={38} />
          </div>

          <div>
            <h3 className="text-lg font-semibold">
              {userState.name || "User"}
            </h3>
            <p className="text-sm text-gray-500">
              Connectify member
            </p>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-5 space-y-5">
          <div>
            <label className="block text-sm font-medium mb-2">
              Full name
            </label>

            <input
              type="text"
              value={name}
              disabled={!editing || loading}
              onChange={(event) => setName(event.target.value)}
              maxLength={50}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Email address
            </label>

            <input
              type="email"
              value={userState.email || ""}
              disabled
              className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-gray-100 text-gray-500"
            />

            <p className="text-xs text-gray-500 mt-2">
              Your registered email address cannot be changed here.
            </p>
          </div>
        </div>

        {message && (
          <p className="text-sm text-green-600">{message}</p>
        )}

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
          {!editing ? (
            <button
              onClick={() => {
                setMessage("");
                setError("");
                setEditing(true);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              <IconEdit size={18} />
              Edit Profile
            </button>
          ) : (
            <>
              <button
                onClick={handleCancel}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50"
              >
                <IconX size={18} />
                Cancel
              </button>

              <button
                onClick={() => void handleSave()}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <IconCheck size={18} />
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
