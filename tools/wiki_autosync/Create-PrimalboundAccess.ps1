# Run on Windows with Microsoft Access installed after downloading the Actions artifact.
param([string]$DataFolder = (Join-Path $PSScriptRoot "wiki_database"),
      [string]$Output = (Join-Path $PSScriptRoot "PrimalboundWiki.accdb"))
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $DataFolder)) { throw "Data folder not found: $DataFolder" }
$tables = @('pages','sections','records','imports','catalog_entities','catalog_sections',
 'catalog_review','entity_candidates','entity_evidence_audit',
 'game_species','game_equipment','game_recipes','game_recipe_costs')
$access = New-Object -ComObject Access.Application
try {
    if (Test-Path $Output) { throw "Output already exists; choose a new filename to avoid overwriting data." }
    $access.NewCurrentDatabase($Output)
    foreach ($table in $tables) {
        $csv = Join-Path $DataFolder ($table + '.csv')
        if (-not (Test-Path $csv)) { Write-Warning "Missing $csv"; continue }
        # acImportDelim=0; acHasFieldNames=True. Creates Access-native tables.
        $access.DoCmd.TransferText(0, $null, $table, $csv, $true)
        Write-Host "Imported $table"
    }
    $access.CloseCurrentDatabase()
    Write-Host "Created Access database: $Output"
    Write-Warning "Imported columns are inferred by Access; review types, keys and relationships before production use."
} finally {
    try { $access.Quit() } catch {}
    [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($access)
}
