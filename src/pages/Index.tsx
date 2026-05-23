import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FiveCardDrawTab from '@/components/FiveCardDrawTab';
import HoldemTab from '@/components/HoldemTab';

const Index = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-3 py-4 sm:py-6">
      <h1 className="font-display text-xl sm:text-2xl font-bold text-primary mb-3 tracking-tight">
        PokerOdds
        <span className="text-muted-foreground text-xs sm:text-sm font-normal ml-2">
          combinatorics explorer
        </span>
      </h1>

      <Tabs defaultValue="holdem" className="w-full max-w-3xl flex flex-col items-center">
        <TabsList className="mb-4">
          <TabsTrigger value="holdem">2+5 Card Draw</TabsTrigger>
          <TabsTrigger value="five">5 Card Draw</TabsTrigger>
        </TabsList>
        <TabsContent value="holdem" className="w-full flex justify-center">
          <HoldemTab />
        </TabsContent>
        <TabsContent value="five" className="w-full flex justify-center">
          <FiveCardDrawTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Index;
