#include "PrimalboundCampaignCatalog.h"
#include "HttpModule.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

UPrimalboundCampaignCatalog::UPrimalboundCampaignCatalog()
{
    PrimaryComponentTick.bCanEverTick = false;
}

void UPrimalboundCampaignCatalog::RefreshCampaign()
{
    if (ManifestUrl.IsEmpty() || !ManifestUrl.StartsWith(TEXT("https://")))
    {
        UE_LOG(LogTemp, Warning, TEXT("Primalbound: catalog URL must use HTTPS"));
        OnCatalogLoaded.Broadcast(false);
        return;
    }

    TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
    Request->SetURL(ManifestUrl);
    Request->SetVerb(TEXT("GET"));
    Request->SetHeader(TEXT("Accept"), TEXT("application/json"));
    Request->SetTimeout(15.0f);
    Request->OnProcessRequestComplete().BindUObject(this, &UPrimalboundCampaignCatalog::HandleManifestResponse);

    if (!Request->ProcessRequest())
    {
        UE_LOG(LogTemp, Warning, TEXT("Primalbound: failed to initiate manifest request"));
        OnCatalogLoaded.Broadcast(false);
    }
}

void UPrimalboundCampaignCatalog::HandleManifestResponse(
    FHttpRequestPtr Request, FHttpResponsePtr Response, bool bWasSuccessful)
{
    if (!bWasSuccessful || !Response.IsValid() || Response->GetResponseCode() != 200)
    {
        UE_LOG(LogTemp, Warning, TEXT("Primalbound: campaign catalog unreachable"));
        OnCatalogLoaded.Broadcast(false);
        return;
    }

    TSharedPtr<FJsonObject> Document;
    const TSharedRef<TJsonReader<>> Reader =
        TJsonReaderFactory<>::Create(Response->GetContentAsString());

    if (!FJsonSerializer::Deserialize(Reader, Document) || !Document.IsValid())
    {
        UE_LOG(LogTemp, Warning, TEXT("Primalbound: invalid catalog JSON"));
        OnCatalogLoaded.Broadcast(false);
        return;
    }

    const TArray<TSharedPtr<FJsonValue>>* Biomes = nullptr;
    if (!Document->TryGetArrayField(TEXT("biomes"), Biomes) || !Biomes || Biomes->IsEmpty())
    {
        OnCatalogLoaded.Broadcast(false);
        return;
    }

    const TSharedPtr<FJsonObject> FirstBiome = (*Biomes)[0]->AsObject();
    const TArray<TSharedPtr<FJsonValue>>* StageValues = nullptr;
    if (!FirstBiome.IsValid() ||
        !FirstBiome->TryGetArrayField(TEXT("stages"), StageValues) || !StageValues)
    {
        OnCatalogLoaded.Broadcast(false);
        return;
    }

    TArray<FPrimalboundCampaignStage> Incoming;
    for (const TSharedPtr<FJsonValue>& Value : *StageValues)
    {
        const TSharedPtr<FJsonObject> StageObject = Value.IsValid() ? Value->AsObject() : nullptr;
        if (!StageObject.IsValid()) continue;

        FPrimalboundCampaignStage Stage;
        if (!StageObject->TryGetStringField(TEXT("id"), Stage.Id) ||
            !StageObject->TryGetStringField(TEXT("name"), Stage.Name) ||
            !StageObject->TryGetStringField(TEXT("enemy"), Stage.Enemy) ||
            !StageObject->TryGetStringField(TEXT("creature"), Stage.Creature) ||
            !StageObject->TryGetNumberField(TEXT("power"), Stage.Power) ||
            !StageObject->TryGetNumberField(TEXT("reward"), Stage.RewardBones) ||
            !StageObject->TryGetNumberField(TEXT("essence"), Stage.RewardPrimeEssence))
        {
            continue;
        }
        Incoming.Add(MoveTemp(Stage));
    }

    if (Incoming.IsEmpty())
    {
        OnCatalogLoaded.Broadcast(false);
        return;
    }

    Stages = MoveTemp(Incoming);
    UE_LOG(LogTemp, Display, TEXT("Primalbound: loaded %d live campaign stages"), Stages.Num());
    OnCatalogLoaded.Broadcast(true);
}
