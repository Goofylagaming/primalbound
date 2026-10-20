#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "PrimalboundCampaignCatalog.generated.h"

/** A single encounter loaded from the same manifest used by the browser game. */
USTRUCT(BlueprintType)
struct FPrimalboundCampaignStage
{
    GENERATED_BODY()

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    FString Id;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    FString Name;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    FString Enemy;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    FString Creature;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    int32 Power = 0;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    int32 RewardBones = 0;

    UPROPERTY(BlueprintReadOnly, Category="Primalbound|Campaign")
    int32 RewardPrimeEssence = 0;
};

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FPrimalboundCatalogLoadEvent, bool, bSuccess);

/**
 * Loads a public, versioned read-only campaign catalog from the hosted browser game.
 * Does not transmit player identifiers or save data.
 */
UCLASS(ClassGroup=(Primalbound), meta=(BlueprintSpawnableComponent))
class PRIMALBOUND_API UPrimalboundCampaignCatalog : public UActorComponent
{
    GENERATED_BODY()

public:
    UPrimalboundCampaignCatalog();

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Primalbound|Online")
    FString ManifestUrl = TEXT("https://primalbound-game.floot.app/primalbound-manifest.json");

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Primalbound|Campaign")
    TArray<FPrimalboundCampaignStage> Stages;

    UPROPERTY(BlueprintAssignable, Category="Primalbound|Campaign")
    FPrimalboundCatalogLoadEvent OnCatalogLoaded;

    UFUNCTION(BlueprintCallable, Category="Primalbound|Campaign")
    void RefreshCampaign();

private:
    void HandleManifestResponse(FHttpRequestPtr Request, FHttpResponsePtr Response, bool bWasSuccessful);
};
