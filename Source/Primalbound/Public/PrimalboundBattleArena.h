#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "PrimalboundBattleArena.generated.h"

class UPrimalboundCampaignCatalog;

USTRUCT(BlueprintType)
struct FPrimalboundDinosaur
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    FName Name = NAME_None;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    int32 Level = 1;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    int32 MaxHealth = 100;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    int32 Health = 100;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    int32 Attack = 15;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    int32 Defense = 5;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    int32 Speed = 10;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound")
    bool bPrime = false;

    bool IsAlive() const { return Health > 0; }
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_ThreeParams(FPrimalboundAttackEvent, FName, Attacker, FName, Target, int32, Damage);
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FPrimalboundBattleEvent, bool, bPlayerWon);

UCLASS(Blueprintable)
class PRIMALBOUND_API APrimalboundBattleArena : public AActor
{
    GENERATED_BODY()

public:
    APrimalboundBattleArena();

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Primalbound|Campaign")
    TObjectPtr<UPrimalboundCampaignCatalog> CampaignCatalog;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound|Campaign")
    bool bAutoStartFirstCampaignStage = true;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound|Arena")
    TArray<FPrimalboundDinosaur> PlayerTeam;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound|Arena")
    TArray<FPrimalboundDinosaur> EnemyTeam;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound|Arena")
    bool bAutoAdvance = false;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound|Arena", meta=(ClampMin="0.2"))
    float SecondsPerRound = 1.25f;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Arena")
    int32 CurrentRound = 0;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Arena")
    bool bBattleRunning = false;

    UPROPERTY(BlueprintAssignable, Category="Primalbound|Events")
    FPrimalboundAttackEvent OnAttack;

    UPROPERTY(BlueprintAssignable, Category="Primalbound|Events")
    FPrimalboundBattleEvent OnBattleFinished;

    UFUNCTION(BlueprintCallable, CallInEditor, Category="Primalbound|Arena")
    void StartSampleBattle();

    /** Run a stage from the live browser campaign catalog. */
    UFUNCTION(BlueprintCallable, Category="Primalbound|Campaign")
    bool StartCampaignStage(int32 StageIndex);

    UFUNCTION(BlueprintCallable, Category="Primalbound|Arena")
    void AdvanceBattleRound();

    UFUNCTION(BlueprintCallable, Category="Primalbound|Arena")
    void StopBattle();

    UFUNCTION(BlueprintCallable, Category="Primalbound|Progression")
    bool UpgradeIronhornToPrime();

protected:
    virtual void BeginPlay() override;
    virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;

private:
    UFUNCTION()
    void HandleCampaignCatalogLoaded(bool bSuccess);

    FTimerHandle RoundTimer;
    void CheckForBattleEnd();
};
