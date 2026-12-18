
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useRecoilValue } from "recoil";
import { useToast } from "@chakra-ui/react";
import {
  IconUserPlus,
  IconRefresh,
  IconCheck,
  IconX,
} from "@tabler/icons-react";

import { apiURL } from "../../recoil/atom";

interface IncomingRequest {
  id: string;
  _id?: string;
  name: string;
  email?: string;
}

export default function IncomingRequestsPanel() {
  const api = useRecoilValue(apiURL);
  const toast = useToast();

  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      const response = await axios.get(
        `${api}/api/request/incoming`,
        { withCredentials: true }
      );

      const incoming = response.data?.contacts;

      setRequests(Array.isArray(incoming) ? incoming : []);
    } catch (error) {
      console.error("Failed to load incoming requests:", error);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void fetchRequests();

    const interval = window.setInterval(() => {
      void fetchRequests();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [fetchRequests]);

  const handleRequest = async (
    contactId: string,
    action: "accept" | "reject"
  ) => {
    if (!contactId) {
      toast({
        title: "Invalid request",
        description: "The requester ID is missing.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setProcessingId(contactId);

    try {
      await axios.post(
        `${api}/api/request/${action}`,
        { contact_id: contactId },
        { withCredentials: true }
      );

      toast({
        title:
          action === "accept"
            ? "Connection request accepted"
            : "Connection request rejected",
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      await fetchRequests();
    } catch (error) {
      console.error(`Failed to ${action} request:`, error);

      toast({
        title: "Request action failed",
        description: "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300">
            <IconUserPlus size={23} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              Incoming Requests
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              People who want to connect with you
            </p>
          </div>

          {requests.length > 0 && (
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
              {requests.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void fetchRequests()}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          <IconRefresh size={17} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="py-6 text-center text-gray-500">
          Loading incoming requests...
        </p>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 py-8 text-center dark:border-gray-600">
          <IconUserPlus
            size={35}
            className="mx-auto mb-3 text-gray-400"
          />
          <h3 className="font-semibold text-gray-700 dark:text-gray-200">
            No pending requests
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            New connection requests will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => {
            const contactId = request.id || request._id || "";
            const isProcessing = processingId === contactId;

            return (
              <div
                key={contactId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
                    {request.name?.charAt(0)?.toUpperCase() || "U"}
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-800 dark:text-white">
                      {request.name || "Unknown user"}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {request.email || "Email unavailable"}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isProcessing || !contactId}
                    onClick={() =>
                      void handleRequest(contactId, "reject")
                    }
                    className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950"
                  >
                    <IconX size={17} />
                    Reject
                  </button>

                  <button
                    type="button"
                    disabled={isProcessing || !contactId}
                    onClick={() =>
                      void handleRequest(contactId, "accept")
                    }
                    className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <IconCheck size={17} />
                    Accept
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
