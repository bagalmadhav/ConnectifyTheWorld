
import LoginLeft from '../LoginPage/LoginLeft';
import Right from './Right';
import { IconHeart } from '@tabler/icons-react';
import logo from '../../assets/logo.png';

export default function Register() {
    return (
        <div className="min-h-screen w-full bg-[#080b18] text-white flex flex-col">
            {/* Header */}
            <header className="h-20 px-6 md:px-16 flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-3">
                    <img src={logo} alt="Connectify logo" className="w-10 h-10" />
                    <span className="text-2xl font-bold tracking-tight">
                        Connectify The World
                    </span>
                </div>

                <span className="hidden sm:block text-xs text-slate-400">
                    YOUR SPACE TO CONNECT
                </span>
            </header>

            {/* Main content */}
            <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 items-center gap-10 px-6 md:px-16 py-12">
                {/* Left section */}
                <section className="w-full min-w-0 max-w-3xl mx-auto overflow-hidden">          <div className="mb-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-4 py-2 text-xs font-semibold tracking-wider text-indigo-300">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        JOIN THE CONNECTIFY THE WORLD COMMUNITY
                    </span>

                    <h1 className="mt-7 text-4xl md:text-6xl font-extrabold leading-tight tracking-tight">
                        Start connecting.
                        <br />
                        <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                            Start collaborating.
                        </span>
                    </h1>

                    <p className="mt-5 max-w-xl text-sm md:text-base leading-7 text-slate-400">
                        Create your Connectify account and bring your conversations,
                        meetings, and team collaboration together in one place.
                    </p>
                </div>

                    <div className="hidden md:block">
                        <LoginLeft
                            color1="text-slate-300"
                            color2="text-white"
                        />
                    </div>
                </section>

                {/* Registration form */}
                <section className="w-full max-w-md mx-auto">
                    <Right />
                </section>
            </main>

            {/* Footer */}
            <footer className="h-12 flex items-center justify-center border-t border-white/10 text-xs text-slate-400">
                Made with <IconHeart size={15} className="mx-1 text-red-500" /> Open Source
            </footer>
        </div>
    );
}
