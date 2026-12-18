
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import ContactProfile from "./ContactProfile";
import Notifications from "../Notifications/Notifications";
import IncomingRequestsPanel from "./IncomingRequestsPanel";
import MainDashboard from "./MainDashboard";
import Chat from "../Chat/Chat";
import DiscoverPeople from "./DiscoverPeople";
import Profile from "../Profile/Profile";
import Settings from "../Settings/Settings";

import {
  IconLayoutDashboard,
  IconUsers,
  IconMessageCircle,
  IconVideo,
  IconCalendarEvent,
  IconBell,
  IconSettings,
  IconLogout,
  IconSun,
  IconMoon,
  IconMenu2,
  IconX,
  IconSparkles,
  IconSearch,
  IconMail,
  IconRefresh,
  IconUserPlus,
  IconUserCircle,
  IconChevronDown,
} from "@tabler/icons-react";

import { useRecoilState, useRecoilValue } from "recoil";
import { user, apiURL } from "../../recoil/atom";
import logo from "../../assets/logo.png";

type Theme = "light" | "dark";

interface Contact {
  id?: string;
  _id?: string;
  userId?: string;
  name?: string;
  email?: string;
}

const navigation = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: IconLayoutDashboard,
  },
  {
    label: "Messages",
    path: "/dashboard/messages",
    icon: IconMessageCircle,
  },
  {
    label: "Meetings",
    path: "/dashboard/meetings",
    icon: IconVideo,
    comingSoon: true,
  },
  {
    label: "Calendar",
    path: "/dashboard/calendar",
    icon: IconCalendarEvent,
    comingSoon: true,
  },
  {
    label: "Contacts",
    path: "/dashboard/contacts",
    icon: IconUsers,
  },
  {
    label: "Discover People",
    path: "/dashboard/discover",
    icon: IconSearch,
  },
  {
    label: "Notifications",
    path: "/dashboard/notifications",
    icon: IconBell,
  },
];

// Contacts page
function ContactsPage({
  api,
  onContactClick,
}: {
  api: string;
  onContactClick: (contact: Contact) => void;
}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(`${api}/api/getcontacts`, {
        withCredentials: true,
      });

      const data = response.data;

      const contactList = Array.isArray(data)
        ? data
        : data?.contacts ?? data?.users ?? [];

      if (!Array.isArray(contactList)) {
        throw new Error("Unexpected contacts API response");
      }

      console.log("Contacts received from backend:", contactList);
      setContacts(contactList);
    } catch (err) {
      console.error("Unable to fetch contacts:", err);
      setError("Unable to load contacts. Please check the backend API.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchContacts();
  }, [fetchContacts]);

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return contacts;
    }

    return contacts.filter((contact) =>
      `${contact.name ?? ""} ${contact.email ?? ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [contacts, search]);

  return (
    <div className="contacts-page">
      <div className="section-heading">
        <div>
          <h2>Contacts</h2>
          <p>Manage the people connected to your workspace.</p>
        </div>

        <button
          className="contacts-refresh"
          onClick={() => void fetchContacts()}
          disabled={loading}
        >
          <IconRefresh size={18} />
          Refresh
        </button>
      </div>

      <div className="contacts-summary">
        <div className="contacts-summary-icon">
          <IconUsers size={25} />
        </div>

        <div>
          <strong>{contacts.length}</strong>
          <span>Connected contacts</span>
        </div>
      </div>

      <div className="contacts-search">
        <IconSearch size={20} />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <div className="contacts-message">
          Loading your contacts...
        </div>
      ) : error ? (
        <div className="contacts-message contacts-error">
          <p>{error}</p>
          <button onClick={() => void fetchContacts()}>
            Try again
          </button>
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="contacts-empty">
          <IconUserPlus size={42} />
          <h3>
            {contacts.length === 0
              ? "No contacts yet"
              : "No matching contacts"}
          </h3>
          <p>
            {contacts.length === 0
              ? "Accept connection requests to build your contact list."
              : "Try searching with another name or email."}
          </p>
        </div>
      ) : (
        <div className="contacts-grid">
          {filteredContacts.map((contact, index) => {
            const name = contact.name || "Unknown user";
            const initial = name.charAt(0).toUpperCase();

            return (
              <motion.div
                className="contact-card"
                key={
                  contact.userId ||
                  contact.id ||
                  contact._id ||
                  contact.email ||
                  index
                }
                role="button"
                tabIndex={0}
                onClick={() => onContactClick(contact)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onContactClick(contact);
                  }
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <div className="contact-avatar">{initial}</div>

                <div className="contact-information">
                  <h3>{name}</h3>
                  <p>
                    <IconMail size={15} />
                    {contact.email || "Email unavailable"}
                  </p>
                </div>

                <span className="contact-connected">
                  Connected
                </span>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Main dashboard
export default function Dashboard() {
  const [userState, setUserState] = useRecoilState(user);
  const api = useRecoilValue(apiURL);
  const location = useLocation();
  const navigate = useNavigate();

  const currentPath =
    location.pathname.replace(/\/+$/, "") || "/";

  const isContactsPage =
    currentPath === "/dashboard/contacts";

  const isDiscoverPeoplePage =
    currentPath === "/dashboard/discover";

  const isNotificationsPage =
    currentPath === "/dashboard/notifications";

  const isMessagesPage =
    currentPath === "/dashboard/messages";

  const isContactProfilePage =
    /^\/dashboard\/contacts\/[^/]+$/.test(currentPath);

  const isProfilePage =
    currentPath === "/dashboard/profile";

  const isSettingsPage =
    currentPath === "/dashboard/settings";

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Close dropdown when navigating to another page.
  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

  // Navigate to selected contact profile.
  const openContactProfile = (contact: Contact) => {
    const contactId = contact.userId;

    if (!contactId) {
      console.error("Contact userId is missing:", contact);
      alert(
        "Cannot open contact profile. The backend did not return the contact's user ID."
      );
      return;
    }

    navigate(
      `/dashboard/contacts/${encodeURIComponent(contactId)}`
    );
  };

  // Theme management.
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("connectify-theme");
    return saved === "dark" ? "dark" : "light";
  });

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("connectify-theme", theme);
  }, [theme]);

  // Fetch logged-in user details.
  useEffect(() => {
    let active = true;

    axios
      .get(`${api}/api/getuserdetails`, {
        withCredentials: true,
      })
      .then((res) => {
        if (active) {
          setUserState(res.data.user);
        }
      })
      .catch((error) => {
        if (active) {
          console.error("Unable to load user details:", error);
        }
      });

    return () => {
      active = false;
    };
  }, [api, setUserState]);

  const toggleTheme = () => {
    setTheme((current) =>
      current === "light" ? "dark" : "light"
    );
  };

  const openProfile = () => {
    setProfileMenuOpen(false);
    navigate("/dashboard/profile");
  };

  const openSettings = () => {
    setProfileMenuOpen(false);
    navigate("/dashboard/settings");
  };

  const logout = () => {
    setProfileMenuOpen(false);
    navigate("/logout");
  };

  const pageTitle = isContactProfilePage
    ? "Contact Profile"
    : isContactsPage
      ? "Contacts"
      : isDiscoverPeoplePage
        ? "Discover People"
        : isNotificationsPage
          ? "Notifications"
          : isMessagesPage
            ? "Messages"
            : isProfilePage
              ? "My Profile"
              : isSettingsPage
                ? "Settings"
                : "Overview";

  return (
    <div className="connectify-shell">
      {/* Sidebar */}
      <aside
        className={`connectify-sidebar ${mobileOpen ? "mobile-open" : ""}`}
      >
        <div className="sidebar-brand">
          <img src={logo} alt="Connectify" />
          <span>Connectify The World</span>

          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <IconX size={21} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="sidebar-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.label}
                to={item.path}
                end={item.label === "Dashboard"}
                onClick={(event) => {
                  if (item.comingSoon) {
                    event.preventDefault();
                  }
                  setMobileOpen(false);
                }}
                className={() => {
                  const isSelected =
                    currentPath === item.path ||
                    (
                      item.path === "/dashboard/contacts" &&
                      isContactProfilePage
                    );

                  return `sidebar-link ${isSelected ? "selected" : ""} ${
                    item.comingSoon ? "future-link" : ""
                  }`;
                }}
                title={
                  item.comingSoon ? "Coming soon" : item.label
                }
              >
                <Icon size={20} stroke={1.8} />
                <span>{item.label}</span>

                {item.comingSoon && (
                  <span className="soon-label">Soon</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar bottom */}
        <div className="sidebar-bottom">
          <div className="workspace-label">PREFERENCES</div>

          <button
            className="sidebar-link"
            onClick={toggleTheme}
          >
            {theme === "light" ? (
              <IconMoon size={20} />
            ) : (
              <IconSun size={20} />
            )}

            <span>
              {theme === "light" ? "Dark mode" : "Light mode"}
            </span>
          </button>

          <NavLink
            to="/logout"
            className="sidebar-link logout-link"
          >
            <IconLogout size={20} />
            <span>Logout</span>
          </NavLink>

          {/* Sidebar profile */}
          <button
            type="button"
            className="sidebar-profile w-full text-left"
            onClick={openProfile}
            title="Open profile"
          >
            <div className="profile-avatar">
              {userState.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="profile-details">
              <strong>{userState.name || "Loading..."}</strong>
              <span>Connectify member</span>
            </div>

            <IconSettings
              size={19}
              className="profile-settings"
            />
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="connectify-main">
        <header className="connectify-header">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <IconMenu2 size={23} />
          </button>

          <div className="header-heading">
            <span className="header-eyebrow">
              YOUR WORKSPACE
            </span>
            <h2>{pageTitle}</h2>
          </div>

          <div className="header-actions">
            <button
              className="icon-action theme-action"
              onClick={toggleTheme}
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === "light" ? (
                <IconMoon size={20} />
              ) : (
                <IconSun size={20} />
              )}
            </button>

            <button
              className="icon-action notification-action"
              title="Notifications"
              aria-label="Open notifications"
              onClick={() => navigate("/dashboard/notifications")}
            >
              <IconBell size={20} />
              <span />
            </button>

            {/* Header profile dropdown */}
            <div className="relative">
              <button
                type="button"
                className="header-user flex items-center gap-2"
                onClick={() =>
                  setProfileMenuOpen((current) => !current)
                }
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Open profile menu"
              >
                <div className="profile-avatar">
                  {userState.name?.charAt(0)?.toUpperCase() || "U"}
                </div>

                <span>{userState.name || "User"}</span>

                <IconChevronDown
                  size={16}
                  className={`transition-transform ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-3 w-56 rounded-xl border border-gray-200 bg-white shadow-xl z-50 overflow-hidden text-gray-800"
                  role="menu"
                >
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="font-semibold truncate">
                      {userState.name || "User"}
                    </p>

                    <p className="text-xs text-gray-500 truncate">
                      {userState.email || ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-sm"
                    onClick={openProfile}
                  >
                    <IconUserCircle size={18} />
                    Profile
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-sm"
                    onClick={openSettings}
                  >
                    <IconSettings size={18} />
                    Settings
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 text-red-600 text-sm border-t border-gray-100"
                    onClick={logout}
                  >
                    <IconLogout size={18} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <motion.section
          className="dashboard-content"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {isMessagesPage ? (
            <Chat />
          ) : isDiscoverPeoplePage ? (
            <DiscoverPeople />
          ) : isContactProfilePage ? (
            <ContactProfile />
          ) : isContactsPage ? (
            <ContactsPage
              api={api}
              onContactClick={openContactProfile}
            />
          ) : isNotificationsPage ? (
            <Notifications />
          ) : isProfilePage ? (
            <Profile />
          ) : isSettingsPage ? (
            <Settings />
          ) : (
            <>
              <div className="welcome-banner">
                <div>
                  <div className="welcome-tag">
                    <IconSparkles size={15} />
                    YOUR CONNECTIVITY HUB
                  </div>

                  <h1>
                    Welcome back, {userState.name || "there"}!
                  </h1>

                  <p>
                    Stay connected with your people. Your
                    workspace starts here.
                  </p>
                </div>

                <div className="welcome-decoration">
                  <IconVideo size={75} stroke={1.2} />
                </div>
              </div>

              {/* Incoming connection requests */}
              <IncomingRequestsPanel />

              <div className="section-heading">
                <div>
                  <h2>Your workspace</h2>
                  <p>
                    Find people and start connecting.
                  </p>
                </div>
              </div>

              <div className="dashboard-workspace">
                <MainDashboard />
              </div>
            </>
          )}
        </motion.section>
      </main>
    </div>
  );
}
