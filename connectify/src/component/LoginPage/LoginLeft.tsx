
import { AnimatedTestimonials } from './animated-testimonials';

import banner1 from '../../assets/banner1.png';
import banner2 from '../../assets/banner2.png';
import banner3 from '../../assets/banner3.png';

interface LoginLeftProps {
  color1?: string;
  color2?: string;
}

export default function LoginLeft({
  color1 = 'text-slate-300',
  color2 = 'text-white',
}: LoginLeftProps) {
  const testimonials = [
    {
      quote:
        'Technology brings people together, making distance irrelevant in creating meaningful connections.',
      name: 'Connecting moments, no matter the distance',
      designation: 'Stay close, wherever you are.',
      src: banner1,
    },
    {
      quote:
        'Enjoy clear and lifelike conversations. Connect with your team and make every discussion count.',
      name: 'Bringing you closer with HD quality',
      designation: 'Better conversations start here.',
      src: banner2,
    },
    {
      quote:
        'Connect across devices and platforms. Make communication simple, consistent and accessible.',
      name: 'Seamless communication, everywhere',
      designation: 'One workspace. Every connection.',
      src: banner3,
    },
  ];

  return (
    <div className="w-full">
      <AnimatedTestimonials
        testimonials={testimonials}
        autoplay={true}
        color1={color1}
        color2={color2}
      />
    </div>
  );
}
