
import { useState } from "react";
import axios from "axios";
import { useRecoilValue } from "recoil";
import {
  IconSearch,
  IconUserPlus,
  IconUsers,
  IconLoader2,
} from "@tabler/icons-react";
import { apiURL } from "../../recoil/atom";

interface SearchUser {
  _id: string;
  name: string;
  email: string;
}

export default function DiscoverPeople() {
  const api = useRecoilValue(apiURL);

  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();

    const searchQuery = query.trim();

    if (searchQuery.length < 2) {
      setError("Enter at least 2 characters to search.");
      setUsers([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setError("");
    setSuccessMessage("");
    setSearched(true);

    try {
      const response = await axios.get(
        `${api}/api/users/search`,
        {
          params: { query: searchQuery },
          withCredentials: true,
        }
      );

      setUsers(response.data.users ?? []);
    } catch (err) {
      console.error("Global user search failed:", err);
      setUsers([]);
      setError(
        "Unable to search users. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (contactId: string) => {
    setSendingId(contactId);
    setError("");
    setSuccessMessage("");

    try {
      await axios.post(
        `${api}/api/request/send`,
        { contact_id: contactId },
        { withCredentials: true }
      );

      setSuccessMessage("Connection request sent successfully.");
    } catch (err: any) {
      console.error("Connection request failed:", err);

      setError(
        err.response?.data?.message ||
        "Unable to send connection request."
      );
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="discover-page">
      <div className="section-heading">
        <div>
          <h2>Discover People</h2>
          <p>
            Find registered Connectify users by name or email.
          </p>
        </div>
      </div>

      <form
        className="contacts-search"
        onSubmit={handleSearch}
      >
        <IconSearch size={20} />

        <input
          type="search"
          placeholder="Search by name or email..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? (
            <IconLoader2 size={18} />
          ) : (
            "Search"
          )}
        </button>
      </form>

      {error && (
        <div className="contacts-message contacts-error">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="contacts-message">
          {successMessage}
        </div>
      )}

      {loading ? (
        <div className="contacts-message">
          Searching registered users...
        </div>
      ) : searched && users.length === 0 && !error ? (
        <div className="contacts-empty">
          <IconUsers size={42} />
          <h3>No users found</h3>
          <p>Try another name or email address.</p>
        </div>
      ) : users.length > 0 ? (
        <div className="contacts-grid">
          {users.map((person) => (
            <div
              className="contact-card"
              key={person._id}
            >
              <div className="contact-avatar">
                {person.name?.charAt(0).toUpperCase() || "U"}
              </div>

              <div className="contact-information">
                <h3>{person.name}</h3>
                <p>{person.email}</p>
              </div>

              <button
                type="button"
                disabled={sendingId === person._id}
                onClick={() => handleSendRequest(person._id)}
              >
                {sendingId === person._id ? (
                  <IconLoader2 size={18} />
                ) : (
                  <IconUserPlus size={18} />
                )}
                Connect
              </button>
            </div>
          ))}
        </div>
      ) : (
        !searched && (
          <div className="contacts-empty">
            <IconSearch size={42} />
            <h3>Find your people</h3>
            <p>Search for registered users to connect with them.</p>
          </div>
        )
      )}
    </div>
  );
}
