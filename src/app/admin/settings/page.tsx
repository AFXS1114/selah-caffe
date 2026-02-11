
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import type { SiteSettings } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Menu, Loader2, Database } from 'lucide-react';
import { seedReviews } from '@/lib/seed';

const formSchema = z.object({
  aboutContent: z.string().min(10, {
    message: 'About content must be at least 10 characters.',
  }),
});

const defaultAboutContent = `Welcome to Selah, a sanctuary in the heart of the city where coffee is more than just a drink—it's an experience. Our name, inspired by the Hebrew word for 'pause and reflect', embodies our mission: to provide a tranquil space for you to savor exceptional coffee and take a moment for yourself.

Founded in 2023, Selah was born from a passion for ethically sourced beans and the art of brewing. We partner with small-scale farmers from around the globe to bring you unique, high-quality coffee. Every cup tells a story of its origin, crafted with care by our dedicated baristas.`;

export default function SettingsPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSeeding, setIsSeeding] = useState(false);

  const settingsDocRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'settings', 'config') : null),
    [firestore]
  );

  const { data: settings, isLoading } = useDoc<SiteSettings>(settingsDocRef);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      aboutContent: '',
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({ aboutContent: settings.aboutContent });
    } else if (!isLoading) {
      // If no settings exist and we're not loading, set the default
      form.reset({ aboutContent: defaultAboutContent });
    }
  }, [settings, isLoading, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!settingsDocRef) return;
    try {
      await setDoc(settingsDocRef, values, { merge: true });
      toast({
        title: 'Success!',
        description: 'Your settings have been updated.',
      });
    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: e.message || 'Could not save settings.',
      });
    }
  }

  const handleSeedData = async () => {
    if (!firestore) {
        toast({
            variant: 'destructive',
            title: 'Firestore not available',
            description: 'Please try again later.',
        });
        return;
    }

    setIsSeeding(true);
    try {
        await seedReviews(firestore);
        toast({
            title: 'Success!',
            description: 'Sample reviews have been added to your database.',
        });
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh! Something went wrong.',
            description: error.message || 'Could not add sample reviews.',
        });
    } finally {
        setIsSeeding(false);
    }
  };

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Settings</h1>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Homepage Content</CardTitle>
            <CardDescription>Manage the content displayed on your public-facing homepage.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-1/4" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-10 w-24" />
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                  <FormField
                    control={form.control}
                    name="aboutContent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg">About Section</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Tell your customers about your coffee shop..."
                            className="min-h-[200px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          This content will be displayed in the "About Selah" section on your homepage. Use double line breaks for new paragraphs.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit">Save Changes</Button>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
        <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Menu Configuration</CardTitle>
                <CardDescription>Manage your menu structure, including categories and item organization.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">
                    Use the category manager to create and organize the tabs that will be displayed on your public menu page.
                  </p>
                  <Button asChild className="w-fit">
                    <Link href="/admin/menu/categories">
                      <Menu className="mr-2 h-4 w-4" /> Manage Menu Categories
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <CardDescription>Actions for seeding or managing sample data.</CardDescription>
              </CardHeader>
              <CardContent>
                  <div className="flex flex-col items-start gap-2">
                    <Button onClick={handleSeedData} disabled={isSeeding}>
                      {isSeeding ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Seeding...</>
                      ) : (
                        <><Database className="mr-2 h-4 w-4" /> Seed Sample Reviews</>
                      )}
                    </Button>
                    <p className="text-xs text-muted-foreground">(This adds 4 sample reviews to your database)</p>
                  </div>
              </CardContent>
            </Card>
        </div>
      </div>
    </main>
  );
}
