import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import Badge, { getBadgeForGoldenGrapes } from "@/components/Badge";
import GrapeSticker from "@/components/GrapeSticker";
import { Trophy, Calendar, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

// Demo data
const rankingData = [
  { id: "2", name: "민수", monthlyCount: 18, goldenGrapes: 52, streak: 12 },
  { id: "3", name: "지영", monthlyCount: 15, goldenGrapes: 8, streak: 8 },
  { id: "1", name: "나", monthlyCount: 12, goldenGrapes: 15, streak: 5, isCurrentUser: true },
  { id: "4", name: "현우", monthlyCount: 10, goldenGrapes: 23, streak: 3 },
  { id: "5", name: "수진", monthlyCount: 8, goldenGrapes: 5, streak: 2 },
];

const Ranking = () => {
  const currentMonth = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' });

  return (
    <div className="min-h-screen gradient-hero pb-24 md:pb-8">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 text-primary">
              <Trophy className="w-6 h-6" />
              <span className="font-semibold">팀 순위</span>
            </div>
            <h1 className="text-2xl font-bold">{currentMonth} 연습 순위</h1>
            <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
              <Calendar className="w-4 h-4" />
              매월 1일에 초기화됩니다
            </p>
          </div>

          {/* Top 3 Podium */}
          <div className="flex items-end justify-center gap-4 py-4">
            {/* 2nd Place */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-2xl shadow-lg mb-2">
                {rankingData[1].name.charAt(0)}
              </div>
              <span className="font-semibold text-sm">{rankingData[1].name}</span>
              <span className="text-xs text-muted-foreground">{rankingData[1].monthlyCount}회</span>
              <div className="mt-2 w-20 h-16 rounded-t-lg bg-gray-200 flex items-center justify-center">
                <span className="text-2xl font-bold text-gray-500">2</span>
              </div>
            </div>

            {/* 1st Place */}
            <div className="flex flex-col items-center -mb-4">
              <div className="relative">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-2xl animate-float">👑</div>
                <div className="w-20 h-20 rounded-full gradient-golden flex items-center justify-center text-3xl shadow-golden mb-2">
                  {rankingData[0].name.charAt(0)}
                </div>
              </div>
              <span className="font-bold">{rankingData[0].name}</span>
              <span className="text-sm text-muted-foreground">{rankingData[0].monthlyCount}회</span>
              <div className="mt-2 w-24 h-24 rounded-t-lg gradient-golden flex items-center justify-center">
                <span className="text-3xl font-bold text-golden-dark">1</span>
              </div>
            </div>

            {/* 3rd Place */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-600 to-amber-700 flex items-center justify-center text-2xl shadow-lg mb-2">
                {rankingData[2].name.charAt(0)}
              </div>
              <span className="font-semibold text-sm">{rankingData[2].name}</span>
              <span className="text-xs text-muted-foreground">{rankingData[2].monthlyCount}회</span>
              <div className="mt-2 w-20 h-12 rounded-t-lg bg-amber-100 flex items-center justify-center">
                <span className="text-2xl font-bold text-amber-700">3</span>
              </div>
            </div>
          </div>

          {/* Full Ranking List */}
          <Card className="p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              전체 순위
            </h2>
            
            <div className="space-y-3">
              {rankingData.map((member, index) => (
                <div
                  key={member.id}
                  className={cn(
                    "flex items-center gap-4 p-4 rounded-xl transition-all",
                    member.isCurrentUser ? "bg-primary/5 ring-1 ring-primary/20" : "bg-muted/50"
                  )}
                >
                  {/* Rank */}
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm",
                    index === 0 && "gradient-golden text-golden-dark",
                    index === 1 && "bg-gray-300 text-gray-700",
                    index === 2 && "bg-amber-600 text-amber-100",
                    index > 2 && "bg-muted text-muted-foreground"
                  )}>
                    {index + 1}
                  </div>

                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full gradient-grape flex items-center justify-center text-xl text-primary-foreground">
                    {member.name.charAt(0)}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{member.name}</span>
                      {member.isCurrentUser && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">나</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <GrapeSticker filled size="sm" />
                        {member.monthlyCount}회
                      </span>
                      <span>•</span>
                      <span>🔥 {member.streak}일 연속</span>
                    </div>
                  </div>

                  {/* Badge */}
                  <Badge level={getBadgeForGoldenGrapes(member.goldenGrapes)} size="sm" showLabel={false} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Ranking;
