import Image from "next/image";

export default function Hero() {
  return (
    <section className="relative h-[60vh] w-full">
      <Image
        src="/images/selah-hero-banner.jpg"
        alt="Selah Cafe - We are open 2pm-10pm"
        fill
        className="object-cover"
        priority
      />
    </section>
  );
}
