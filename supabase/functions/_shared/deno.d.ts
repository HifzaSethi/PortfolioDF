declare const Deno: {
  env: { get(key: string): string | undefined };
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
};

declare module 'npm:@supabase/supabase-js@2.49.1' {
  export * from '@supabase/supabase-js';
}
