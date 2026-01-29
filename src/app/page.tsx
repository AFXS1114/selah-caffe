'use client';

import { useState } from 'react';
import Header from '@/components/layout/Header';
import Hero from '@/components/sections/Hero';
import About from '@/components/sections/About';
import MenuList from '@/components/menu/MenuList';
import Footer from '@/components/layout/Footer';
import ReviewList from '@/components/reviews/ReviewList';
import ReviewFormModal from '@/components/reviews/ReviewFormModal';
import { Button } from '@/components/ui/button';
import { MessageSquarePlus } from 'lucide-react';

export default function Home() {
  const [isReviewModalOpen, setReviewModalOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow">
        <Hero />
        <About />
        <MenuList />
        <ReviewList />
      </main>
      <Footer />
      <Button
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg"
        size="icon"
        onClick={() => setReviewModalOpen(true)}
      >
        <MessageSquarePlus className="h-6 w-6" />
        <span className="sr-only">Leave a Review</span>
      </Button>
      <ReviewFormModal isOpen={isReviewModalOpen} onClose={() => setReviewModalOpen(false)} />
    </div>
  );
}
