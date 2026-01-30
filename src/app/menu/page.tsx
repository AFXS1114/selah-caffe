import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FullMenu from '@/components/menu/FullMenu';

export default function MenuPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow">
        <FullMenu />
      </main>
      <Footer />
    </div>
  );
}
