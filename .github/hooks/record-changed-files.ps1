function Get-ChangedPaths($value, [System.Collections.Generic.List[string]]$result) {
    if ($value -is [string]) {
        foreach ($match in [regex]::Matches($value, "(?m)^\*\*\* (?:Add|Update|Delete) File: (.+)$")) {
            $result.Add($match.Groups[1].Value.Trim())
        }
        return
    }

    if ($value -is [array]) {
        foreach ($item in $value) { Get-ChangedPaths $item $result }
        return
    }

    if ($null -eq $value -or $value -isnot [pscustomobject]) { return }

    foreach ($property in $value.PSObject.Properties) {
        if ($property.Name -in @("path", "file", "filename", "filePath", "file_path", "target") -and $property.Value -is [string]) {
            $result.Add($property.Value)
        } else {
            Get-ChangedPaths $property.Value $result
        }
    }
}

function ConvertTo-SafeRelativePath([string]$candidate, [string]$root, [string]$rootPrefix) {
    if ([string]::IsNullOrWhiteSpace($candidate) -or $candidate -match "[`0`r`n]") { return $null }

    $normalized = $candidate.Trim().Replace("\", "/")
    if ($normalized -match "^(?:[A-Za-z]:|/)") { return $null }

    $segments = $normalized.Split("/")
    $invalidSegments = @($segments | Where-Object { $_ -in @("", ".", "..") })
    if ($segments.Count -eq 0 -or $invalidSegments.Count -gt 0) { return $null }

    $absolutePath = [System.IO.Path]::GetFullPath((Join-Path $root ($segments -join [System.IO.Path]::DirectorySeparatorChar)))
    if (-not $absolutePath.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) { return $null }

    return $segments -join "/"
}

$ErrorActionPreference = "Stop"
$inputText = [Console]::In.ReadToEnd()

if (-not [string]::IsNullOrWhiteSpace($inputText)) {
    try {
        $event = $inputText | ConvertFrom-Json
    } catch {
        [Console]::Error.WriteLine("Hook input was not valid JSON.")
        exit 1
    }

    if ($null -eq $event -or $event -is [array] -or $event -isnot [pscustomobject]) {
        [Console]::Error.WriteLine("Hook input must be a JSON object.")
        exit 1
    }

    $toolName = $event.toolName
    if (-not $toolName) { $toolName = $event.tool_name }

    if ($toolName -match "^(edit|create|apply_patch|write_file|replace_string_in_file|multi_replace_string_in_file|insert_edit_into_file)$") {
        $changedPaths = [System.Collections.Generic.List[string]]::new()
        Get-ChangedPaths $event.toolArgs $changedPaths
        if ($null -eq $event.toolArgs) { Get-ChangedPaths $event.tool_input $changedPaths }

        $root = [System.IO.Path]::GetFullPath((Get-Location).Path)
        $rootPrefix = $root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
        $safePaths = [System.Collections.Generic.List[string]]::new()

        foreach ($candidate in $changedPaths) {
            $relativePath = ConvertTo-SafeRelativePath $candidate $root $rootPrefix
            if ($relativePath -and $relativePath -ne ".sdlc/pending-doc-sync.txt" -and -not $safePaths.Contains($relativePath)) {
                $safePaths.Add($relativePath)
            }
        }

        if ($safePaths.Count -gt 0) {
            $pendingDirectory = Join-Path $root ".sdlc"
            [System.IO.Directory]::CreateDirectory($pendingDirectory) | Out-Null
            $pendingFile = Join-Path $pendingDirectory "pending-doc-sync.txt"
            $content = [string]::Join("`n", $safePaths) + "`n"
            [System.IO.File]::AppendAllText($pendingFile, $content, [System.Text.UTF8Encoding]::new($false))
        }
    }
}

[Console]::Out.WriteLine("{}")
