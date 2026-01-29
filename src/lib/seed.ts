import { collection, addDoc, serverTimestamp, Firestore } from 'firebase/firestore';
import type { Review } from '@/types';

// Omit 'id' and 'createdAt' as they will be auto-generated
type ReviewSeedData = Omit<Review, 'id' | 'createdAt'>;

const sampleReviews: ReviewSeedData[] = [
    {
        name: 'Alice Johnson',
        reviewText: "Absolutely love the ambiance and the coffee is top-notch! The baristas are so friendly and skilled. The 'Selah Signature' blend is a must-try. I'll definitely be back!",
        rating: 5,
        showOnHomepage: true,
    },
    {
        name: 'Bob Williams',
        reviewText: "A great place to work and sip on a delicious latte. The wifi is fast and there are plenty of outlets. The music is a bit loud sometimes, but overall a fantastic spot.",
        rating: 4,
        showOnHomepage: true,
    },
    {
        name: 'Charlie Brown',
        reviewText: "The espresso was a bit too bitter for my taste, but the pastries were divine. The almond croissant was flaky and perfect. It's a beautiful cafe, very aesthetically pleasing.",
        rating: 3,
        showOnHomepage: false,
    },
     {
        name: 'Diana Prince',
        reviewText: "Found my new favorite coffee shop! The cold brew is smooth and strong, and the staff remembers my order. It feels like a real community here. Highly recommended.",
        rating: 5,
        showOnHomepage: true,
    }
];

export async function seedReviews(firestore: Firestore) {
    const reviewsCollection = collection(firestore, 'reviews');
    const promises = sampleReviews.map(review => 
        addDoc(reviewsCollection, {
            ...review,
            createdAt: serverTimestamp()
        })
    );
    await Promise.all(promises);
}
