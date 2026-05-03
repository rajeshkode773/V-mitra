import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin, useSignup } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, LogIn, ChevronRight, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signupSchema = loginSchema.extend({
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().min(10, "Valid phone number is required"),
});

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [, setLocation] = useLocation();
  const { setToken, token } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();

  const loginMutation = useLogin();
  const signupMutation = useSignup();

  if (token) {
    setLocation("/home");
    return null;
  }

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: "", password: "", fullName: "", phone: "" },
  });

  const onLoginSubmit = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data }, {
      onSuccess: (res) => {
        setToken(res.token);
        toast({ title: "Welcome back!" });
        setLocation("/home");
      },
      onError: () => {
        toast({ title: "Login failed", description: "Please check your credentials", variant: "destructive" });
      }
    });
  };

  const onSignupSubmit = (data: z.infer<typeof signupSchema>) => {
    signupMutation.mutate({ data: { ...data, language } }, {
      onSuccess: (res) => {
        setToken(res.token);
        toast({ title: "Account created successfully!" });
        setLocation("/home");
      },
      onError: () => {
        toast({ title: "Signup failed", description: "Please try again later", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-gradient-to-br from-background via-orange-50 to-green-50 dark:from-background dark:via-orange-950/20 dark:to-green-950/20 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary/20 blur-3xl pointer-events-none" />
      
      <div className="w-full max-w-md z-10">
        <div className="flex justify-end mb-4">
          <LanguageSelector />
        </div>
        
        <div className="mb-8 text-center space-y-2">
          <div className="w-24 h-24 mx-auto bg-card rounded-3xl shadow-[8px_8px_16px_rgba(0,0,0,0.1),-8px_-8px_16px_rgba(255,255,255,0.8)] dark:shadow-[8px_8px_16px_rgba(0,0,0,0.4),-8px_-8px_16px_rgba(255,255,255,0.05)] flex items-center justify-center mb-6">
            <img src="/favicon.svg" alt="Logo" className="w-16 h-16 drop-shadow-sm" />
          </div>
          <h1 className="text-4xl font-extrabold text-foreground tracking-tight">V Mitra</h1>
          <p className="text-lg text-muted-foreground font-medium">Your AI Election Friend</p>
        </div>

        <div className="bg-card/80 backdrop-blur-xl rounded-[2rem] p-8 shadow-[12px_12px_24px_rgba(0,0,0,0.08),-12px_-12px_24px_rgba(255,255,255,0.9)] border border-white/40 dark:shadow-[12px_12px_24px_rgba(0,0,0,0.3),-12px_-12px_24px_rgba(255,255,255,0.05)] dark:border-white/5 relative">
          <AnimatePresence mode="wait">
            {isLogin ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl font-bold mb-6 text-foreground">Welcome Back</h2>
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-5">
                    <FormField
                      control={loginForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80 ml-2">Email</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your email" {...field} className="rounded-2xl bg-background/50 h-14 px-5 border-transparent shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),inset_-3px_-3px_7px_rgba(255,255,255,0.5)] focus-visible:ring-primary/50" />
                          </FormControl>
                          <FormMessage className="ml-2" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80 ml-2">Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Enter your password" {...field} className="rounded-2xl bg-background/50 h-14 px-5 border-transparent shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),inset_-3px_-3px_7px_rgba(255,255,255,0.5)] focus-visible:ring-primary/50" />
                          </FormControl>
                          <FormMessage className="ml-2" />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      className="w-full h-14 text-lg font-bold rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_8px_16px_-4px_rgba(255,140,0,0.4)] transition-all active:scale-[0.98]"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "Logging in..." : "Log In"}
                      <LogIn className="w-5 h-5 ml-2" />
                    </Button>
                  </form>
                </Form>
              </motion.div>
            ) : (
              <motion.div
                key="signup"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl font-bold mb-6 text-foreground">Create Account</h2>
                <Form {...signupForm}>
                  <form onSubmit={signupForm.handleSubmit(onSignupSubmit)} className="space-y-4">
                    <FormField
                      control={signupForm.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80 ml-2">Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your full name" {...field} className="rounded-2xl bg-background/50 h-12 px-5 border-transparent shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),inset_-3px_-3px_7px_rgba(255,255,255,0.5)] focus-visible:ring-primary/50" />
                          </FormControl>
                          <FormMessage className="ml-2" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={signupForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80 ml-2">Email</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your email" {...field} className="rounded-2xl bg-background/50 h-12 px-5 border-transparent shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),inset_-3px_-3px_7px_rgba(255,255,255,0.5)] focus-visible:ring-primary/50" />
                          </FormControl>
                          <FormMessage className="ml-2" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={signupForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80 ml-2">Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter your phone number" {...field} className="rounded-2xl bg-background/50 h-12 px-5 border-transparent shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),inset_-3px_-3px_7px_rgba(255,255,255,0.5)] focus-visible:ring-primary/50" />
                          </FormControl>
                          <FormMessage className="ml-2" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={signupForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground/80 ml-2">Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Create a password" {...field} className="rounded-2xl bg-background/50 h-12 px-5 border-transparent shadow-[inset_2px_2px_5px_rgba(0,0,0,0.05),inset_-3px_-3px_7px_rgba(255,255,255,0.5)] focus-visible:ring-primary/50" />
                          </FormControl>
                          <FormMessage className="ml-2" />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      className="w-full h-14 text-lg font-bold rounded-2xl bg-secondary hover:bg-secondary/90 text-secondary-foreground shadow-[0_8px_16px_-4px_rgba(46,139,87,0.4)] mt-2 transition-all active:scale-[0.98]"
                      disabled={signupMutation.isPending}
                    >
                      {signupMutation.isPending ? "Creating..." : "Sign Up"}
                      <UserPlus className="w-5 h-5 ml-2" />
                    </Button>
                  </form>
                </Form>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="mt-8 text-center border-t border-border/50 pt-6">
            <p className="text-muted-foreground font-medium mb-3">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <Button
              variant="outline"
              onClick={() => setIsLogin(!isLogin)}
              className="w-full rounded-2xl h-12 border-primary/20 text-primary hover:bg-primary/5 font-semibold"
            >
              {isLogin ? "Create New Account" : "Log In Instead"}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
