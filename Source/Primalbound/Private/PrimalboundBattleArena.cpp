#include "PrimalboundBattleArena.h"
#include "PrimalboundCampaignCatalog.h"
#include "Engine/World.h"
#include "TimerManager.h"

namespace
{
    FPrimalboundDinosaur MakeDino(const TCHAR* Name, int32 HP, int32 Attack, int32 Defense, int32 Speed)
    {
        FPrimalboundDinosaur Dino;
        Dino.Name = FName(Name);
        Dino.MaxHealth = HP;
        Dino.Health = HP;
        Dino.Attack = Attack;
        Dino.Defense = Defense;
        Dino.Speed = Speed;
        return Dino;
    }

    bool HasLiving(const TArray<FPrimalboundDinosaur>& Team)
    {
        for (const FPrimalboundDinosaur& Dino : Team)
        {
            if (Dino.IsAlive()) return true;
        }
        return false;
    }

    int32 SelectTarget(const TArray<FPrimalboundDinosaur>& Team)
    {
        int32 Target = INDEX_NONE;
        for (int32 I = 0; I < Team.Num(); ++I)
        {
            if (Team[I].IsAlive() && (Target == INDEX_NONE || Team[I].Health < Team[Target].Health))
            {
                Target = I;
            }
        }
        return Target;
    }
}

APrimalboundBattleArena::APrimalboundBattleArena()
{
    PrimaryActorTick.bCanEverTick = false;
    CampaignCatalog = CreateDefaultSubobject<UPrimalboundCampaignCatalog>(TEXT("CampaignCatalog"));
}

void APrimalboundBattleArena::BeginPlay()
{
    Super::BeginPlay();
    if (CampaignCatalog)
    {
        CampaignCatalog->OnCatalogLoaded.AddDynamic(this, &APrimalboundBattleArena::HandleCampaignCatalogLoaded);
        CampaignCatalog->RefreshCampaign();
    }
}

void APrimalboundBattleArena::HandleCampaignCatalogLoaded(bool bSuccess)
{
    if (bSuccess && bAutoStartFirstCampaignStage)
    {
        StartCampaignStage(0);
    }
}

bool APrimalboundBattleArena::StartCampaignStage(int32 StageIndex)
{
    if (!CampaignCatalog || !CampaignCatalog->Stages.IsValidIndex(StageIndex))
    {
        UE_LOG(LogTemp, Warning, TEXT("Primalbound: campaign stage %d unavailable; check manifest"), StageIndex);
        return false;
    }
    StopBattle();
    const FPrimalboundCampaignStage& Stage = CampaignCatalog->Stages[StageIndex];

    // Starter party matches the web version. Meshes and user save sync are separate milestones.
    PlayerTeam = {
        MakeDino(TEXT("Ragnar"), 160, 23, 6, 12),
        MakeDino(TEXT("Thorne"), 225, 14, 10, 8),
        MakeDino(TEXT("Swift"), 118, 19, 4, 18)
    };
    EnemyTeam = {
        MakeDino(*Stage.Enemy, 140 + Stage.Power * 3,
            FMath::Max(12, Stage.Power / 3), FMath::Max(2, Stage.Power / 18), 9)
    };
    CurrentRound = 0;
    bBattleRunning = true;
    bAutoAdvance = true;
    UE_LOG(LogTemp, Display, TEXT("Primalbound: started %s against %s"),
        *Stage.Name, *Stage.Enemy);

    if (GetWorld())
    {
        GetWorldTimerManager().SetTimer(RoundTimer, this,
            &APrimalboundBattleArena::AdvanceBattleRound,
            FMath::Max(0.2f, SecondsPerRound), true);
    }
    return true;
}

void APrimalboundBattleArena::StartSampleBattle()
{
    StopBattle();
    PlayerTeam = {
        MakeDino(TEXT("Ironhorn"), 180, 23, 12, 7),
        MakeDino(TEXT("Razor"), 100, 26, 5, 18),
        MakeDino(TEXT("Thorn"), 140, 18, 9, 9),
        MakeDino(TEXT("Ember"), 95, 29, 4, 15),
        MakeDino(TEXT("Fern"), 115, 19, 7, 13)
    };
    EnemyTeam = {
        MakeDino(TEXT("Fernreach Raptor"), 95, 17, 3, 17),
        MakeDino(TEXT("Feral Hunter"), 110, 18, 5, 14),
        MakeDino(TEXT("Marsh Stalker"), 105, 19, 5, 11),
        MakeDino(TEXT("Thicket Brute"), 145, 16, 10, 6),
        MakeDino(TEXT("Fernreach Alpha"), 165, 20, 8, 10)
    };
    CurrentRound = 0;
    bBattleRunning = true;
    UE_LOG(LogTemp, Display, TEXT("Primalbound: Fernreach sample battle started"));
    if (bAutoAdvance && GetWorld())
    {
        GetWorldTimerManager().SetTimer(RoundTimer, this, &APrimalboundBattleArena::AdvanceBattleRound, FMath::Max(0.2f, SecondsPerRound), true);
    }
}

void APrimalboundBattleArena::AdvanceBattleRound()
{
    if (!bBattleRunning) return;

    ++CurrentRound;
    struct FTurn { bool bPlayer; int32 Index; int32 Speed; };
    TArray<FTurn> Order;
    for (int32 I = 0; I < PlayerTeam.Num(); ++I)
        if (PlayerTeam[I].IsAlive()) Order.Add({true, I, PlayerTeam[I].Speed});
    for (int32 I = 0; I < EnemyTeam.Num(); ++I)
        if (EnemyTeam[I].IsAlive()) Order.Add({false, I, EnemyTeam[I].Speed});

    Order.StableSort([](const FTurn& A, const FTurn& B) { return A.Speed > B.Speed; });

    for (const FTurn& Turn : Order)
    {
        TArray<FPrimalboundDinosaur>& Allies = Turn.bPlayer ? PlayerTeam : EnemyTeam;
        TArray<FPrimalboundDinosaur>& Opponents = Turn.bPlayer ? EnemyTeam : PlayerTeam;
        if (!Allies.IsValidIndex(Turn.Index) || !Allies[Turn.Index].IsAlive()) continue;
        const int32 Target = SelectTarget(Opponents);
        if (Target == INDEX_NONE) break;

        FPrimalboundDinosaur& Defender = Opponents[Target];
        const FPrimalboundDinosaur& Attacker = Allies[Turn.Index];
        const int32 Damage = FMath::Max(1, Attacker.Attack + (Attacker.bPrime ? 8 : 0) - Defender.Defense);
        Defender.Health = FMath::Max(0, Defender.Health - Damage);
        UE_LOG(LogTemp, Display, TEXT("Primalbound Round %d: %s hit %s for %d (%d HP left)"),
            CurrentRound, *Attacker.Name.ToString(), *Defender.Name.ToString(), Damage, Defender.Health);
        OnAttack.Broadcast(Attacker.Name, Defender.Name, Damage);
    }
    CheckForBattleEnd();
}

void APrimalboundBattleArena::CheckForBattleEnd()
{
    const bool bPlayersAlive = HasLiving(PlayerTeam);
    const bool bEnemiesAlive = HasLiving(EnemyTeam);
    if (bPlayersAlive && bEnemiesAlive) return;
    StopBattle();
    const bool bWon = bPlayersAlive && !bEnemiesAlive;
    UE_LOG(LogTemp, Display, TEXT("Primalbound battle ended: %s"), bWon ? TEXT("Victory") : TEXT("Defeat"));
    OnBattleFinished.Broadcast(bWon);
}

void APrimalboundBattleArena::StopBattle()
{
    bBattleRunning = false;
    if (GetWorld()) GetWorldTimerManager().ClearTimer(RoundTimer);
}

bool APrimalboundBattleArena::UpgradeIronhornToPrime()
{
    if (bBattleRunning) return false;
    for (FPrimalboundDinosaur& Dino : PlayerTeam)
    {
        if (Dino.Name == FName(TEXT("Ironhorn")) && !Dino.bPrime)
        {
            Dino.bPrime = true;
            Dino.MaxHealth += 70;
            Dino.Health = Dino.MaxHealth;
            Dino.Attack += 10;
            Dino.Defense += 5;
            return true;
        }
    }
    return false;
}

void APrimalboundBattleArena::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
    StopBattle();
    Super::EndPlay(EndPlayReason);
}
