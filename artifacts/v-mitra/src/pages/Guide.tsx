import { useState } from "react";
import { speak, stopSpeaking } from "@/lib/tts";
import { useLanguage } from "@/lib/language";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, Play, Square, FileText, Vote, AlertCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const guideContent = [
  {
    id: "what",
    title: "What is an Election?",
    icon: Vote,
    content: "An election is how we choose our leaders. Every citizen above 18 years can vote. Your vote is your voice in how the country is run."
  },
  {
    id: "how",
    title: "How to Vote",
    icon: FileText,
    content: "1. Go to your polling booth.\n2. Show your Voter ID.\n3. Get your finger marked with ink.\n4. Go to the EVM machine.\n5. Press the blue button next to your chosen symbol.\n6. Wait for the beep sound."
  },
  {
    id: "voter-id",
    title: "Voter ID Process",
    icon: BookOpen,
    content: "You need a Voter ID (EPIC) to vote. You can apply online or at your local election office. Keep your Aadhaar card and address proof ready."
  },
  {
    id: "rules",
    title: "Campaign Rules",
    icon: AlertCircle,
    content: "No one can force you or pay you to vote for them. Voting is a secret. If someone tries to buy your vote, report it to 1800-111-406."
  }
];

export default function Guide() {
  const { getLocale } = useLanguage();
  const [playingId, setPlayingId] = useState<string | null>(null);

  const handlePlay = (id: string, text: string) => {
    if (playingId === id) {
      stopSpeaking();
      setPlayingId(null);
    } else {
      speak(text, getLocale());
      setPlayingId(id);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <BookOpen className="w-6 h-6" />
          Voting Guide
        </h2>
        <p className="text-sm opacity-90 mt-1">Simple steps to cast your vote</p>
      </div>

      <Accordion type="single" collapsible className="w-full space-y-3">
        {guideContent.map((section) => (
          <AccordionItem key={section.id} value={section.id} className="bg-card border rounded-2xl px-2 shadow-sm overflow-hidden">
            <AccordionTrigger className="hover:no-underline py-4 px-2">
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <section.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="font-bold text-lg">{section.title}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-4 pt-2">
              <div className="bg-muted p-4 rounded-xl relative">
                <Button
                  size="icon"
                  variant={playingId === section.id ? "destructive" : "secondary"}
                  className="absolute top-2 right-2 w-10 h-10 rounded-full shadow-sm"
                  onClick={() => handlePlay(section.id, section.content)}
                >
                  {playingId === section.id ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4 ml-1" />}
                </Button>
                <div className="pr-12 whitespace-pre-line text-base leading-relaxed text-foreground/90">
                  {section.content}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
