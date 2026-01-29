'use client';

import { useState, useEffect, useRef } from 'react';
import Header from '@/components/layout/Header';
import Hero from '@/components/sections/Hero';
import About from '@/components/sections/About';
import MenuList from '@/components/menu/MenuList';
import Footer from '@/components/layout/Footer';
import ReviewList from '@/components/reviews/ReviewList';
import ReviewFormModal from '@/components/reviews/ReviewFormModal';
import { Button } from '@/components/ui/button';
import { MessageSquarePlus } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Home() {
  const [isReviewModalOpen, setReviewModalOpen] = useState(false);
  const [isReviewSectionVisible, setIsReviewSectionVisible] = useState(false);
  const reviewSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsReviewSectionVisible(entry.isIntersecting);
      },
      {
        rootMargin: '-100px', // Trigger when the section is 100px from the viewport edge
        threshold: 0.1,
      }
    );

    const currentRef = reviewSectionRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow">
        <Hero />
        <About />
        <MenuList />
        <div ref={reviewSectionRef}>
          <ReviewList />
        </div>
      </main>
      <Footer />

      <Button
        onClick={() => setReviewModalOpen(true)}
        className={cn(
          'fixed bottom-6 right-6 rounded-full shadow-lg transition-all duration-500 ease-in-out flex items-center justify-center overflow-hidden whitespace-nowrap',
          isReviewSectionVisible
            ? 'w-auto h-14 px-6 gap-3'
            : 'h-14 w-14'
        )}
      >
        <MessageSquarePlus className="h-6 w-6 flex-shrink-0" />
        {isReviewSectionVisible && (
          <span className="text-sm font-medium">
            Take a pause and write a review for us. Click Me!
          </span>
        )}
        {!isReviewSectionVisible && <span className="sr-only">Leave a Review</span>}
      </Button>

      <ReviewFormModal isOpen={isReviewModalOpen} onClose={() => setReviewModalOpen(false)} />
    </div>
  );
}
