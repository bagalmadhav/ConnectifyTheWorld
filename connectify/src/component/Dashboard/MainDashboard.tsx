import {
    IconUserSearch,
    IconArrowRight,
    IconX,
    IconVideo,
    IconPhoneOff
} from '@tabler/icons-react';

import { Input, Button } from '@nextui-org/react';
import { useToast } from '@chakra-ui/react';

import {
    useEffect,
    useRef,
    useState,
    type Dispatch,
    type SetStateAction
} from 'react';

import axios from 'axios';

import {
    websocketstate,
    apiURL,
    user,
    incomingCallState,
    incomingIceCandidatesState,
    type IncomingCall
} from '../../recoil/atom';

import {
    useRecoilState,
    useRecoilValue
} from 'recoil';

import {
    useNavigate,
    Route,
    Routes
} from 'react-router-dom';

import sampleimage from '../../assets/sample.png';
import Request from '../Request/Request';

interface Contact {
    _id: string;
    name: string;
    userId: string;
}

// Main Dashboard
export default function MainDashboard() {
    const webs = useRecoilValue(websocketstate);

    const [incoming, setIncoming] =
        useRecoilState(incomingCallState);

    const [icecandidatebuffer, setIcecandidatebuffer] =
        useRecoilState(incomingIceCandidatesState);

    return (
        <>
            <Routes>
                <Route path="/" element={<Contactboard />} />
                <Route path="/request" element={<Request />} />
            </Routes>

            <div className="w-full">
                {incoming && (
                    <Incomingbox
                        data={incoming}
                        setIncoming={setIncoming}
                        webs={webs}
                        icecandidate={icecandidatebuffer}
                        setIceCandidates={setIcecandidatebuffer}
                    />
                )}

                {incoming === null && <Rightbox />}
            </div>
        </>
    );
}

// Contact Search
function Contactboard() {
    const [flag, setFlag] = useState(false);
    const [contact, setContact] = useState<any>(null);

    const url = useRecoilValue(apiURL);
    const emailInput = useRef<HTMLInputElement>(null);
    const toast = useToast();

    function ontype() {
        const email = emailInput.current?.value.trim();

        if (!email) return;

        axios.post(
            `${url}/api/finduser`,
            { email },
            { withCredentials: true }
        )
            .then((res) => {
                setFlag(true);
                setContact(res.data.user);
            })
            .catch((err) => {
                console.error('User search failed:', err);

                toast({
                    title: 'Search failed',
                    description:
                        err.response?.data?.message ||
                        'Unable to find user',
                    status: 'error',
                    duration: 3000,
                    isClosable: true
                });
            });
    }

    return (
        <div className="h-full w-full sm:w-max flex items-center flex-col p-2 bg-white">
            <div className="flex items-center">
                {flag ? (
                    <IconX
                        className="h-8 w-8 cursor-pointer"
                        onClick={() => {
                            setFlag(false);
                            setContact(null);
                        }}
                    />
                ) : (
                    <IconUserSearch className="h-8 w-8" />
                )}

                <Input
                    ref={emailInput}
                    placeholder="Search User"
                    className="sm:w-96 w-full"
                />

                <IconArrowRight
                    onClick={ontype}
                    className="h-10 w-10 cursor-pointer"
                />
            </div>

            {flag ? (
                <UserProfile contact={contact} />
            ) : (
                <Contacts />
            )}
        </div>
    );
}

// Fetch Contacts
function Contacts() {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);

    const url = useRecoilValue(apiURL);

    useEffect(() => {
        let active = true;

        axios.get(
            `${url}/api/getcontacts`,
            { withCredentials: true }
        )
            .then((res) => {
                if (active) {
                    setContacts(res.data.contacts || []);
                }
            })
            .catch((err) => {
                console.error(
                    'Fetching contacts failed:',
                    err
                );
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [url]);

    if (loading) {
        return (
            <div className="p-6">
                Loading contacts...
            </div>
        );
    }

    if (contacts.length === 0) {
        return (
            <div className="h-full w-max flex justify-center items-center">
                <h1>No contacts found</h1>
            </div>
        );
    }

    return (
        <div className="h-full w-full flex flex-col items-center p-2 sm:p-0">
            {contacts.map((contact) => (
                <ContactCard
                    key={contact._id}
                    contact={contact}
                />
            ))}
        </div>
    );
}

// Individual Contact
function ContactCard({
    contact
}: {
    contact: Contact;
}) {
    const navigate = useNavigate();

    function call(id: string) {
        navigate('/meeting', {
            state: {
                type: 'call',
                id,
                name: contact.name
            }
        });
    }

    return (
        <div className="h-20 w-11/12 sm:w-96 flex justify-between items-center bg-gray-200 dark:bg-gray-800 rounded-lg sm:p-4 m-2">
            <div className="flex items-center">
                <h1 className="ml-4">
                    {contact.name}
                </h1>
            </div>

            <div className="flex items-center">
                <IconVideo
                    onClick={() => call(contact.userId)}
                    className="h-8 w-8 sm:m-0 m-2 hover:scale-150 cursor-pointer transition-all"
                />
            </div>
        </div>
    );
}

// Search Result Profile
function UserProfile({
    contact
}: {
    contact: any;
}) {
    const url = useRecoilValue(apiURL);
    const toast = useToast();

    function onAdd() {
        if (!contact?._id) {
            toast({
                title: 'User not found',
                status: 'error',
                duration: 2000
            });

            return;
        }

        axios.post(
            `${url}/api/request/send`,
            { contact_id: contact._id },
            { withCredentials: true }
        )
            .then(() => {
                toast({
                    title: 'Request sent',
                    description:
                        'The connection request has been sent',
                    status: 'success',
                    duration: 2000,
                    isClosable: true
                });
            })
            .catch((err) => {
                console.error(
                    'Sending request failed:',
                    err
                );

                toast({
                    title: 'Request failed',
                    description:
                        err.response?.data?.message ||
                        'Unable to send request',
                    status: 'error',
                    duration: 3000,
                    isClosable: true
                });
            });
    }

    if (!contact) {
        return (
            <div className="p-4">
                No user found.
            </div>
        );
    }

    return (
        <div className="w-full mt-4 flex flex-row justify-between items-center border-2 rounded sm:p-2 hover:bg-slate-200">
            <div>
                <h1 className="text-2xl">
                    {contact.name}
                </h1>

                <h1>
                    {contact.email}
                </h1>
            </div>

            <div>
                <Button
                    onClick={onAdd}
                    color="primary"
                >
                    Send Request
                </Button>
            </div>
        </div>
    );
}

// Dashboard Welcome Panel
function Rightbox() {
    const userState = useRecoilValue(user);

    return (
        <div className="h-full w-full hidden sm:flex justify-center items-center">
            <div className="flex justify-center items-center flex-col">
                <img
                    src={sampleimage}
                    alt="video call"
                    className="h-96 w-110"
                />

                <div>
                    Welcome, {userState.name}! Ready to connect with your team or loved ones?
                </div>

                <div>
                    Start or join a call now!
                </div>
            </div>
        </div>
    );
}

// Incoming Call Popup
function Incomingbox({
    data,
    setIncoming,
    webs,
    icecandidate,
    setIceCandidates
}: {
    data: IncomingCall;
    setIncoming: Dispatch<SetStateAction<IncomingCall | null>>;
    webs: WebSocket | null;
    icecandidate: RTCIceCandidateInit[];
    setIceCandidates: Dispatch<SetStateAction<RTCIceCandidateInit[]>>;
}) {
    const navigate = useNavigate();
    const toast = useToast();

    useEffect(() => {
        const audio = new Audio('/ringtone.mp3');
        audio.loop = true;

        audio.play().catch((error) => {
            console.error(
                'Unable to play ringtone:',
                error
            );
        });

        return () => {
            audio.pause();
            audio.currentTime = 0;
        };
    }, []);

    // Accept Incoming Call
    function acceptCall() {
        if (
            !webs ||
            webs.readyState !== WebSocket.OPEN
        ) {
            toast({
                title: 'Server disconnected',
                description:
                    'Cannot accept the call while disconnected',
                status: 'error',
                duration: 3000
            });

            return;
        }

        const bufferedCandidates = [...icecandidate];

        setIncoming(null);

        navigate('/meeting', {
            state: {
                ...data,
                icecandidate: bufferedCandidates
            }
        });
    }

    // Reject Incoming Call
    function rejectCall() {
        if (webs?.readyState === WebSocket.OPEN) {
            webs.send(JSON.stringify({
                type: 'call-rejected',
                userId: data.userId
            }));
        }

        setIncoming(null);
        setIceCandidates([]);

        toast({
            title: 'Call rejected',
            status: 'info',
            duration: 2000,
            isClosable: true
        });
    }

    return (
        <div className="absolute z-10 top-0 sm:static left-0 h-full w-full sm:bg-gray-200 dark:bg-gray-800 flex justify-center items-center">
            <div className="flex justify-center items-center flex-col gap-4 bg-blue-500 p-10 rounded-2xl text-white shadow-2xl">
                <h1 className="text-3xl">
                    {data.name} is calling...
                </h1>

                <div className="flex gap-4">
                    <Button
                        onClick={acceptCall}
                        className="bg-green-500 hover:bg-green-600 rounded-circle animate-bounce shadow-2xl"
                    >
                        <IconVideo
                            stroke={2}
                            size={80}
                            color="black"
                        />
                    </Button>

                    <Button
                        onClick={rejectCall}
                        className="bg-red-500 hover:bg-red-600 rounded-circle shadow-2xl"
                    >
                        <IconPhoneOff
                            stroke={2}
                            size={80}
                        />
                    </Button>
                </div>
            </div>
        </div>
    );
}