
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  IconArrowLeft,
  IconMail,
  IconVideo,
  IconMessageCircle,
  IconUser,
  IconShieldCheck,
} from "@tabler/icons-react";

import { useRecoilValue } from "recoil";
import { apiURL } from "../../recoil/atom";

interface Contact {
  userId?: string;
  name?: string;
  email?: string;
}

export default function ContactProfile() {
  const location = useLocation();
  const navigate = useNavigate();
  const api = useRecoilValue(apiURL);

  // Read the contact ID directly from the URL.
  const pathParts = location.pathname.split("/").filter(Boolean);
  const contactId = pathParts[pathParts.length - 1];

  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      if (
        !contactId ||
        contactId === "contacts" ||
        contactId === "dashboard"
      ) {
        setError("Contact ID is missing from the URL.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await axios.get(
          `${api}/api/contacts/${encodeURIComponent(contactId)}`,
          { withCredentials: true }
        );

        if (!response.data?.contact) {
          throw new Error("Contact data was not returned by the server.");
        }

        if (isMounted) {
          setContact(response.data.contact);
        }
      } catch (err) {
        console.error("Unable to load contact profile:", err);

        if (isMounted) {
          setError(
            axios.isAxiosError(err)
              ? err.response?.data?.message ||
                  "Unable to load this contact profile."
              : "Unable to load this contact profile."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [api, contactId]);

  if (loading) {
    return (
      <div className="contacts-message">
        Loading contact profile...
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="contacts-message contacts-error">
        <p>{error || "Contact not found."}</p>

        <button onClick={() => navigate("/dashboard/contacts")}>
          Back to Contacts
        </button>
      </div>
    );
  }

  const name = contact.name || "Unknown user";
  const initial = name.charAt(0).toUpperCase();

  // Your backend contact schema stores the MongoDB ID in userId.
  const actualUserId = contact.userId || contactId;

  return (
    <div className="contacts-page contact-profile-page">
      <button
        className="contacts-refresh"
        onClick={() => navigate("/dashboard/contacts")}
      >
        <IconArrowLeft size={18} />
        Back to Contacts
      </button>

      <div className="contact-profile-card">
        <div className="contact-profile-cover" />

        <div className="contact-profile-content">
          <div className="contact-profile-avatar">
            {initial}
          </div>

          <span className="contact-connected">
            Connected
          </span>

          <h1>{name}</h1>

          <p className="contact-profile-subtitle">
            Connectify The World contact
          </p>

          <div className="contact-profile-details">
            <div>
              <IconMail size={20} />
              <div>
                <span>Email address</span>
                <strong>
                  {contact.email || "Not available"}
                </strong>
              </div>
            </div>

            <div>
              <IconUser size={20} />
              <div>
                <span>Contact ID</span>
                <strong>{actualUserId}</strong>
              </div>
            </div>

            <div>
              <IconShieldCheck size={20} />
              <div>
                <span>Connection status</span>
                <strong>Connected</strong>
              </div>
            </div>
          </div>

          <div className="contact-profile-actions">
            <button
              className="contact-message-button"
              disabled
              title="Messaging is not implemented yet"
            >
              <IconMessageCircle size={19} />
              Message — Coming soon
            </button>

            <button
              className="contact-call-button"
              disabled={!actualUserId}
              onClick={() =>
                navigate("/meeting", {
                  state: {
                    type: "call",
                    id: actualUserId,
                    name,
                  },
                })
              }
            >
              <IconVideo size={19} />
              Video Call
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
