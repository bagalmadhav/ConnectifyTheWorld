
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

type Testimonial = {
  quote: string;
  name: string;
  designation: string;
  src: string;
};

interface AnimatedTestimonialsProps {
  testimonials: Testimonial[];
  autoplay?: boolean;
  color1?: string;
  color2?: string;
}

export const AnimatedTestimonials = ({
  testimonials,
  autoplay = false,
  color1 = '',
  color2 = '',
}: AnimatedTestimonialsProps) => {
  const [active, setActive] = useState(0);

  const handleNext = () => {
    setActive((prev) => (prev + 1) % testimonials.length);
  };

  const handlePrev = () => {
    setActive((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  useEffect(() => {
    if (!autoplay || testimonials.length <= 1) return;

    const interval = setInterval(handleNext, 5000);
    return () => clearInterval(interval);
  }, [autoplay, testimonials.length]);

  if (!testimonials.length) return null;

  const current = testimonials[active];

  return (
    <div className="w-full max-w-full px-2 py-8 md:px-4">
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-10">

        {/* Image section */}
        <div className="relative mx-auto h-[230px] w-full max-w-[360px] sm:h-[280px] md:h-[300px] md:max-w-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.src}
              initial={{ opacity: 0, scale: 0.92, x: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.92, x: -20 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <img
                src={current.src}
                alt={current.name}
                draggable={false}
                className="h-full w-full rounded-2xl object-contain drop-shadow-2xl"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Text section */}
        <div className="flex min-w-0 flex-col justify-center text-center md:text-left">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className={`text-xl font-extrabold leading-snug md:text-2xl ${color2}`}>
                {current.name}
              </h2>

              <p className="mt-2 text-xs font-medium text-indigo-300">
                {current.designation}
              </p>

              <p className={`mt-5 text-sm leading-7 md:text-base ${color1}`}>
                {current.quote}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="mt-7 flex justify-center gap-3 md:justify-start">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-indigo-500"
            >
              <IconArrowLeft size={20} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next testimonial"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-indigo-500"
            >
              <IconArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
