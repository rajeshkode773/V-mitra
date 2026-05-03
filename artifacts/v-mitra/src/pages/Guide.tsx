import { useState } from "react";
import { speak, stopSpeaking } from "@/lib/tts";
import { useLanguage } from "@/lib/language";
import { useT } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BookOpen, Play, Square, FileText, Vote, AlertCircle,
  Calendar, UserCheck, Megaphone, BarChart3, Trophy, ChevronRight
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const timelineSteps = [
  { icon: UserCheck, color: "bg-blue-500", labelKey: "voterReg", desc: "Register yourself as a voter using your Aadhaar or other ID proof at your local election office or online on voters.eci.gov.in" },
  { icon: Megaphone, color: "bg-orange-500", labelKey: "campaignPeriod", desc: "Political parties and candidates campaign to win votes. No one should force or pay you to vote for them." },
  { icon: Vote, color: "bg-green-500", labelKey: "votingDay", desc: "Go to your assigned polling booth. Show your Voter ID card. Get your finger inked. Press the button next to your chosen symbol on the EVM." },
  { icon: BarChart3, color: "bg-purple-500", labelKey: "counting", desc: "After voting day ends, all votes are counted by election officials under strict supervision." },
  { icon: Trophy, color: "bg-yellow-500", labelKey: "results", desc: "The candidate with the most votes wins and becomes the elected representative for your area." },
];

const guideContent = [
  {
    id: "what",
    title: "What is an Election?",
    icon: Vote,
    content: "An election is how we choose our leaders. Every citizen above 18 years can vote. Your vote is secret and powerful. It decides who runs our country, state, and local area. Elections happen every 5 years in India for Lok Sabha, State Assembly, and local bodies.",
  },
  {
    id: "how",
    title: "How to Vote",
    icon: FileText,
    content: "Step 1: Find your polling booth on your Voter ID slip or on voterportal.eci.gov.in\nStep 2: Carry your Voter ID card or any government photo ID\nStep 3: Stand in queue and wait for your turn\nStep 4: Show your ID to the polling officer\nStep 5: Get your finger marked with indelible ink\nStep 6: Go to the EVM machine and press the button next to your chosen symbol\nStep 7: Wait for the beep — your vote is recorded!",
  },
  {
    id: "voter-id",
    title: "Voter ID Process",
    icon: BookOpen,
    content: "To get a Voter ID (EPIC card):\n1. Visit voters.eci.gov.in or your local election office\n2. Fill Form 6 with your name, age, address, and photo\n3. Submit Aadhaar, address proof, and passport photo\n4. Your Voter ID will arrive within 30 days\n\nIf you are already registered, download your Voter ID online at voterportal.eci.gov.in",
  },
  {
    id: "rules",
    title: "Campaign Rules",
    icon: AlertCircle,
    content: "Important rules you must know:\n- No one can force you to vote for anyone\n- Voting is completely secret — no one can see your vote\n- Bribery (money or gifts for votes) is illegal and punishable\n- No campaigning allowed within 48 hours of voting\n- If someone threatens you, call 1950 immediately\n- Report bribery: 1800-111-406 (toll free)",
  },
];

export default function Guide() {
  const { getLocale } = useLanguage();
  const t = useT();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playingTimeline, setPlayingTimeline] = useState<number | null>(null);

  const handlePlay = (id: string, text: string) => {
    if (playingId === id) { stopSpeaking(); setPlayingId(null); }
    else { speak(text, getLocale()); setPlayingId(id); }
  };

  const handleTimelinePlay = (idx: number, text: string) => {
    if (playingTimeline === idx) { stopSpeaking(); setPlayingTimeline(null); }
    else { speak(text, getLocale()); setPlayingTimeline(idx); }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <div className="bg-primary p-4 rounded-2xl text-primary-foreground shadow-sm">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <BookOpen className="w-6 h-6" />
          {t("votingGuide")}
        </h2>
        <p className="text-sm opacity-90 mt-1">{t("simpleSteps")}</p>
      </div>

      {/* Election Timeline */}
      <Card className="rounded-2xl p-4 border shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-primary" />
          <h3 className="font-bold text-lg">{t("electionTimeline")}</h3>
        </div>
        <div className="relative">
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />
          <div className="space-y-4">
            {timelineSteps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="flex gap-3 relative">
                  <div className={`w-10 h-10 rounded-full ${step.color} text-white flex items-center justify-center shrink-0 z-10 shadow-md`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 bg-muted/50 rounded-xl p-3 ml-1">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-sm">{t(step.labelKey)}</p>
                      <Button
                        variant="ghost" size="icon"
                        className="w-7 h-7 rounded-full shrink-0"
                        onClick={() => handleTimelinePlay(idx, `${t(step.labelKey)}. ${step.desc}`)}
                      >
                        {playingTimeline === idx ? <Square className="w-3 h-3 text-destructive" /> : <Play className="w-3 h-3 text-primary ml-0.5" />}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Education Accordion */}
      <Accordion type="single" collapsible className="w-full space-y-3">
        {guideContent.map((section) => (
          <AccordionItem key={section.id} value={section.id} className="bg-card border rounded-2xl px-2 shadow-sm overflow-hidden">
            <AccordionTrigger className="hover:no-underline py-4 px-2">
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <section.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="font-bold text-base">{section.title}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-2 pb-4 pt-1">
              <div className="bg-muted/50 p-4 rounded-xl relative">
                <Button
                  size="icon"
                  variant={playingId === section.id ? "destructive" : "secondary"}
                  className="absolute top-2 right-2 w-9 h-9 rounded-full shadow-sm"
                  onClick={() => handlePlay(section.id, section.content)}
                >
                  {playingId === section.id ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </Button>
                <div className="pr-12 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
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
