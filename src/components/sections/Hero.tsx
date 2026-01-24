import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function Hero() {
  const heroImage = PlaceHolderImages.find((img) => img.id === "hero");

  return (
    <section className="relative h-[60vh] w-full text-white">
      {heroImage && (
        <Image
          src={heroImage.imageUrl}
          alt={heroImage.description}
          fill
          className="object-cover"
          priority
          data-ai-hint={heroImage.imageHint}
        />
      )}
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
        <h1 className="font-headline text-7xl md:text-9xl tracking-[0.2em] animate-fade-in-down">
          SELAH
        </h1>
        <p className="mt-4 text-lg md:text-xl text-stone-200 animate-fade-in-up">
          A moment of pause, a sip of peace.
        </p>
      </div>
    </section>
  );
}
