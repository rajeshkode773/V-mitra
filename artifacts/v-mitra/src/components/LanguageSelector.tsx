import { useLanguage, languages } from "@/lib/language";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Globe } from "lucide-react";

export function LanguageSelector() {
  const { language, setLanguage } = useLanguage();

  return (
    <Select value={language} onValueChange={setLanguage}>
      <SelectTrigger className="w-[140px] h-10 rounded-full bg-card border-border shadow-sm text-sm font-medium">
        <Globe className="w-4 h-4 mr-2 text-primary" />
        <SelectValue placeholder="Language" />
      </SelectTrigger>
      <SelectContent>
        {languages.map((lang) => (
          <SelectItem key={lang.code} value={lang.code} className="cursor-pointer">
            {lang.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
