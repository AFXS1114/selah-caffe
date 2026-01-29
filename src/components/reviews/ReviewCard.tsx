'use client';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Star, Quote, User as UserIcon } from 'lucide-react';
import type { Review } from '@/types';

interface ReviewCardProps {
  review: Review;
}

const StarRating = ({ rating }: { rating: number }) => (
  <div className="flex items-center gap-1">
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`h-5 w-5 ${
          i < rating ? 'fill-yellow-400 text-yellow-400' : 'fill-muted stroke-muted-foreground'
        }`}
      />
    ))}
  </div>
);

export default function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between overflow-hidden bg-card p-6 shadow-md transition-all hover:shadow-xl">
      <div>
        <Quote className="h-8 w-8 text-primary/50" />
        <p className="mt-4 text-muted-foreground italic">"{review.reviewText}"</p>
      </div>
      <div className="mt-6">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                 <Avatar>
                    <AvatarImage src={`https://i.pravatar.cc/150?u=${review.id}`} alt={review.name} />
                    <AvatarFallback>
                        <UserIcon />
                    </AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold text-foreground">{review.name}</p>
                </div>
            </div>
            <StarRating rating={review.rating} />
        </div>
      </div>
    </Card>
  );
}
