---
author: "Ralf Richter"
title: "Azure Dynamic Sessions: isolierte Codeausführung per MCP einrichten"
description: "Azure Dynamic Sessions stellen kurzlebige, isolierte Ausführungsumgebungen aus einem Session Pool bereit. Dieser Schnellstart richtet einen Python-Pool mit MCP-Endpunkt ein, startet eine Umgebung und führt darin einen Test aus."
takeaway: "Azure Dynamic Sessions geben einem Agenten eine eigene, kurzlebige Umgebung, in der er Code ausführen kann, getrennt vom Agentenprozess. Dieser Schnellstart demonstriert die Verbindung und Codeausführung. Er weist keinen Effizienzgewinn nach. Ob Dynamic Sessions bei deinem Anwendungsfall Tokens, Laufzeit oder Kosten sparen, musst du mit deinem eigenen Agenten und Arbeitsablauf messen."
audience: "Plattformteams, Entwickler"
topics: ["Praxis"]
publishedAt: "2026-12-21"
status: "published"
---

![Azure Dynamic Session einmalige Einrichtung und Nutzung durch den Agenten](/media/azure-dynamic-sessions-mit-mcp-isolierte-python-ausfuhrung-im-schnellstart-3d8606428a0b8cf4f197.png)

In meinem Artikel [„Ist MCP obsolete? Nein – aber der universelle Einsatz ist es“](https://somewhatelse.de/artikel/mcp-ist-nicht-obsolet-aber-der-reflex-alles-uber-mcp-zu-losen/?utm_source=chatgpt.com) geht es darum, für jede Aufgabe den passenden Anschluss zu wählen. Dieses Tutorial betrachtet einen konkreten Fall: Ein Agent soll generierten Python-Code in einer isolierten Azure-Sitzung ausführen. Wenn der Code Daten dort filtert oder zusammenfasst und nur ein kleines Ergebnis ans Modell zurückgibt, könnte das Modell weniger Kontext verarbeiten müssen. Ob sich dadurch Tokens, Laufzeit oder Kosten sparen lassen, hängt aber von der Aufgabe ab und muss gemessen werden. MCP bleibt in diesem Beispiel der Kommunikationsweg zur Dynamic Session – keine allgemeine API-Vermittlung oder Werkzeugsuche.

> Quellenhinweis: Die Azure-Konfiguration und die MCP-Aufrufe bauen auf Microsofts Python-Tutorial zu Dynamic Sessions auf. 
> Diese Anleitung ordnet den Ablauf im Kontext des oben verlinkten Artikels ein und ergänzt ihn um einen eigenen Effizienzvergleich.

## Wofür Dynamic Sessions gedacht sind

Azure Dynamic Sessions sind kurzlebige Ausführungsumgebungen innerhalb von Azure Container Apps. Eine Sitzung wird aus einem Pool bereitgestellt und nach Abschluss der Aufgabe oder dem Ende der konfigurierten Abkühlphase wieder entfernt. Das eignet sich insbesondere für Code, der nicht im Prozess des aufrufenden Agenten laufen soll.

Mit aktivierter MCP-Unterstützung kann ein Agent eine Python- oder Shell-Umgebung starten und darin Code ausführen. Der MCP-Endpunkt erschließt damit die Ausführungsumgebung des Pools. Er ist nicht als allgemeines Verzeichnis externer Werkzeuge oder als Vermittlung beliebiger APIs zu verstehen.

Die isolierte Sitzung reduziert die direkte Kopplung an den Agentenprozess, macht die Ausführung aber nicht risikofrei. Gerade Shell-Sitzungen können weitreichende Betriebssystemaktionen ausführen. Netzwerkzugriff, Berechtigungen und Secrets benötigen deshalb weiterhin eigene Schutzmaßnahmen.

## Azure und die Ressourcengruppe vorbereiten

Für den Schnellstart benötigst du ein Azure-Abonnement mit den erforderlichen Berechtigungen sowie Azure CLI, curl und jq. Die folgenden Schritte aktualisieren die CLI, registrieren den benötigten Ressourcenanbieter und melden dich bei Azure an.

Voraussetzungen
- Azure-Abonnement mit Berechtigung, eine Ressourcengruppe und einen Session Pool anzulegen
- Azure CLI
- curl und jq
- Optional: VS Code mit GitHub Copilot, wenn du den Pool mit einem Agenten verbinden willst
- Eine unterstützte Region. Die Liste kann sich ändern: [Dynamic Sessions unterstützte Regionen](https://learn.microsoft.com/en-us/azure/container-apps/sessions#supported-regions)

## Azure vorbereiten

Führe die Befehle in Bash, macOS Terminal oder WSL aus

```bash
az upgrade
az provider register --namespace Microsoft.App
az extension add --name containerapp --allow-preview true --upgrade
az login
```

Wenn dein Konto mehrere Abonnements erreicht, kontrolliere die Liste und wähle das Abonnement aus, in dem der Test-Pool entstehen soll.

```bash
az account list --output table
az account set --subscription "<DEINE-SUBSCRIPTION-ID>"
```

Lege anschließend Namen und Region fest und erstelle eine separate Ressourcengruppe. Die gewählte Region muss Dynamic Sessions unterstützen.

```bash
export RESOURCE_GROUP="rg-mcp-dynamic-demo"
export SESSION_POOL_NAME="python-mcp-demo"
export LOCATION="germanywestcentral"
export SUBSCRIPTION_ID="$(az account show --query id -o tsv)"

az group create --name "$RESOURCE_GROUP" --location "$LOCATION"
```

## Einen MCP-fähigen Python-Pool bereitstellen

Die Vorlage erstellt einen dynamisch verwalteten Python-Pool, aktiviert den MCP-Server und versieht inaktive Sitzungen mit einem zeitgesteuerten Lebenszyklus. Sie erlaubt außerdem ausgehenden Netzwerkzugriff. Deaktiviere diesen Zugriff in der Vorlage, wenn die auszuführenden Aufgaben keine externen Verbindungen benötigen. Erstelle im aktuellen Verzeichnis die Datei deploy.json mit folgendem Inhalt:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "name": { "type": "String" },
    "location": { "type": "String" }
  },
  "resources": [
    {
      "type": "Microsoft.App/sessionPools",
      "apiVersion": "2025-10-02-preview",
      "name": "[parameters('name')]",
      "location": "[parameters('location')]",
      "properties": {
        "poolManagementType": "Dynamic",
        "containerType": "PythonLTS",
        "scaleConfiguration": {
          "maxConcurrentSessions": 5
        },
        "sessionNetworkConfiguration": {
          "status": "EgressEnabled"
        },
        "dynamicPoolConfiguration": {
          "lifecycleConfiguration": {
            "lifecycleType": "Timed",
            "coolDownPeriodInSeconds": 300
          }
        },
        "mcpServerSettings": {
          "isMCPServerEnabled": true
        }
      }
    }
  ]
}
```
Die Einstellungen wählen eine Python-Laufzeit, aktivieren den MCP-Endpunkt und beenden inaktive Sitzungen nach 5 Minuten. Die Vorlage erlaubt Netzwerkzugriff nach außen. Wenn deine Aufgaben keinen Internetzugriff brauchen, stelle sessionNetworkConfiguration.status auf EgressDisabled.

Die verwendete Schnittstelle gehört zu einer Preview-Fassung. Prüfe deshalb vor der Bereitstellung, ob API-Version, Laufzeittyp und MCP-Einstellungen noch mit dem aktuellen Microsoft-Learn-Tutorial übereinstimmen.

```bash
az deployment group create \
  --resource-group "$RESOURCE_GROUP" \
  --template-file deploy.json \
  --parameters name="$SESSION_POOL_NAME" location="$LOCATION"
```

## MCP-Endpunkt abrufen und Python ausführen

Nach der Bereitstellung liest der nächste Schritt den MCP-Endpunkt aus und ruft die Zugangsdaten des Pools ab. Behandle den zurückgegebenen Schlüssel als Secret, gib ihn nicht in Protokollen aus und übernimm ihn nicht in ein Repository.

```bash
export MCP_ENDPOINT="$(az rest --method GET \
  --uri "https://management.azure.com/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$RESOURCE_GROUP/providers/Microsoft.App/sessionPools/$SESSION_POOL_NAME" \
  --uri-parameters api-version=2025-10-02-preview \
  --query "properties.mcpServerSettings.mcpServerEndpoint" -o tsv)"

export API_KEY="$(az rest --method POST \
  --uri "https://management.azure.com/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$RESOURCE_GROUP/providers/Microsoft.App/sessionPools/$SESSION_POOL_NAME/fetchMCPServerCredentials" \
  --uri-parameters api-version=2025-10-02-preview \
  --query "apiKey" -o tsv)"

echo "$MCP_ENDPOINT"
```
Der API-Schlüssel gilt für den gesamten Session Pool: Wer ihn besitzt, kann Umgebungen starten und Code ausführen. Behandle ihn als Secret; committe ihn nicht in ein Repository. Hier erfährst Du mehr: [Sicherheitsdokumentation zu MCP auf Azure Container Apps](https://learn.microsoft.com/en-us/azure/container-apps/mcp-authentication#security-recommendations-for-dynamic-sessions)
Initialisiere nun die MCP-Verbindung mit dem Endpunkt und dem Schlüssel.

```bash
curl -sS -X POST "$MCP_ENDPOINT" \
  -H "Content-Type: application/json" \
  -H "x-ms-apikey: $API_KEY" \
  -d '{"jsonrpc":"2.0","id":"1","method":"initialize"}'
```

Der folgende Aufruf startet eine Umgebung und übernimmt deren Kennung aus der strukturierten Antwort. Diese Kennung verbindet die anschließende Codeausführung mit derselben Sitzung.

```bash
RESPONSE="$(curl -sS -X POST "$MCP_ENDPOINT" \
  -H "Content-Type: application/json" \
  -H "x-ms-apikey: $API_KEY" \
  -d '{"jsonrpc":"2.0","id":"2","method":"tools/call","params":{"name":"launchShell","arguments":{}}}')"

export ENVIRONMENT_ID="$(echo "$RESPONSE" | jq -r '.result.structuredContent.environmentId')"
echo "$ENVIRONMENT_ID"
```

Zum Funktionstest sendest du eine kleine Python-Berechnung an die gestartete Umgebung. Die Berechnung läuft damit nicht im lokalen Agentenprozess, sondern in der zugewiesenen Sitzung des Pools.

```bash
BODY="$(jq -n \
  --arg env "$ENVIRONMENT_ID" \
  --arg code 'import math; print(math.factorial(10))' \
  '{jsonrpc:"2.0",id:"3",method:"tools/call",params:{name:"runPythonCodeInRemoteEnvironment",arguments:{environmentId:$env,pythonCode:$code}}}')"

curl -sS -X POST "$MCP_ENDPOINT" \
  -H "Content-Type: application/json" \
  -H "x-ms-apikey: $API_KEY" \
  -d "$BODY"
```
In der Antwort sollte stdout den Wert 3628800 enthalten. launchShell liefert die Umgebungs-ID; die isolierte Sitzung wird beim ersten Befehl zugewiesen.

## Optional mit VS Code verbinden und anschließend aufräumen

Für einen lokalen Test mit GitHub Copilot in VS Code kannst du den MCP-Endpunkt als HTTP-Server konfigurieren. Die gezeigte Datei enthält einen Platzhalter für den Schlüssel. Verwende in einem echten Projekt eine geeignete Secret-Verwaltung und committe keine Datei mit einem eingetragenen Schlüssel.

```json
{
  "servers": {
    "aca-python-sessions": {
      "type": "http",
      "url": "<MCP_ENDPOINT>",
      "headers": {
        "x-ms-apikey": "<API_KEY>"
      }
    }
  }
}
```

Prüfe im Agent-Modus, ob der konfigurierte Server in der Tool-Liste erscheint. Ein geeigneter erster Test ist eine klar begrenzte Python-Aufgabe. Die erfolgreiche Verbindung zeigt die Codeausführung über MCP, nicht den Zugriff auf beliebige externe APIs oder eine allgemeine Werkzeugsuche.

Beispielprompt:
Starte eine Python-Umgebung und berechne die ersten 20 Fibonacci-Zahlen.

## Ressourcen löschen

Wenn die Ressourcengruppe nur für diesen Schnellstart angelegt wurde, kannst du sie nach dem Test löschen. Kontrolliere vorher, dass sie keine Ressourcen enthält, die erhalten bleiben müssen.

```bash
az group delete --name "$RESOURCE_GROUP"
```

Damit steht ein vollständiger Minimalpfad: Pool bereitstellen, Zugangsdaten schützen, eine isolierte Sitzung starten, Code über MCP ausführen und die Testumgebung wieder entfernen. Für produktive Nutzung kommen insbesondere restriktive Netzwerkregeln, kontrollierte Berechtigungen und eine sichere Verwaltung des Pool-Schlüssels hinzu.

## Was macht der Markt ?
Die Angebote sind nur teilweise direkt vergleichbar: Anthropic optimiert Tool-Nutzung im Claude-System; Azure, AWS, E2B und Modal stellen vor allem Umgebungen für isolierte Code-Ausführung bereit. Außerdem ist das `mcp-cli` aus dem Microsoft-Beitrag ein eigenständiges Open-Source-Projekt, kein Microsoft-Dienst. 

| Ansatz | Stärken | Nachteile / passt besonders, wenn … |
|---|---|---|
| **Anthropic: Tool Search + Programmatic Tool Calling** | Sucht Tools bei Bedarf und kann mehrstufige Aufrufe samt Datenverarbeitung in Code orchestrieren. So können Tool-Schemas und Zwischenergebnisse den Modellkontext weniger belasten. | Die Funktionen sind an Claude und dessen Developer Platform gebunden. Die Suche bringt einen zusätzlichen Schritt; Code-Orchestrierung lohnt sich vor allem bei großen Datenmengen oder mehreren Tool-Aufrufen. **Passend:** viele Tools und komplexe Abläufe im Claude-Stack.  |
| **MCP-CLI von philschmid** | Ein Agent kann MCP-Tools auflisten oder durchsuchen, das Schema eines ausgewählten Tools ansehen und es aufrufen. Das Projekt unterstützt stdio- und HTTP-Server. | Es ist ein CLI-Client, keine Sandbox. Der Agent muss die CLI nutzen können und die Entdeckungs-Schritte passend ausführen. **Passend:** Coding-Agenten mit vielen MCP-Servern und Kommandozeilenzugriff.  |
| **Azure Container Apps Dynamic Sessions** | Verwaltete, isolierte Sitzungen für Python oder Shell; Azure stellt dafür einen MCP-Endpunkt bereit. **Passend:** KI-generierten Code in Azure ausführen, ohne selbst einen MCP-Server für die Sandbox zu betreiben. | Stark auf Code-Ausführung zugeschnitten, nicht auf die Suche in vielen fachlichen Tools. Der plattformverwaltete MCP-Server ist als Preview dokumentiert; Schlüssel und Netzwerkzugriff müssen sorgfältig verwaltet werden.  |
| **AWS Bedrock AgentCore Code Interpreter** | Verwaltete Code-Ausführung mit AWS-IAM-Rollen und konfigurierbaren Netzwerkmodi, einschließlich VPC-Zugriff. **Passend:** Agenten und Daten liegen bereits in AWS. | Bindet die Lösung an AgentCore und AWS-Konzepte wie IAM und VPC.  |
| **E2B** | SDK-basierte Cloud-Sandboxes, die sich in unterschiedliche Agenten und Anwendungen einbinden lassen. **Passend:** eine spezialisierte Sandbox für Agenten bauen, ohne die gesamte Anwendung auf Azure oder AWS auszurichten. | Zusätzlicher Anbieter und SDK-/Betriebsintegration.  |
| **Modal** | Sandboxes für nicht vertrauenswürdigen Code mit wählbarer gVisor- oder MicroVM-Ausführung und konfigurierbarer Netzwerkkontrolle. **Passend:** flexible Ausführung und Compute-Anforderungen, die über eine einfache Python-Sandbox hinausgehen. | Eigenes Plattformmodell und zusätzliche Integration; Sicherheits- und Netzwerkregeln müssen passend konfiguriert werden.  |

Faustregel: Geht es um zu viele Tool-Beschreibungen, sind Anthropic Tool Search oder MCP-CLI relevant. Geht es um generierten Code, Berechnungen oder große Datenverarbeitung, vergleiche Azure, AWS, E2B und Modal nach vorhandener Cloud, benötigtem Netzwerkzugriff, Isolation und Integrationsaufwand. Die Anbieterangaben sind keine unabhängigen Leistungsbenchmarks; Latenz und Kosten solltest du mit deinem eigenen Ablauf messen.

- [Anthropic: Advanced tool use](https://www.anthropic.com/research/advanced-tool-use)
- [MCP-CLI-Repository](https://github.com/philschmid/mcp-cli)
- [Azure Dynamic Sessions mit MCP](https://learn.microsoft.com/en-us/azure/container-apps/mcp-overview)
- [AWS Bedrock AgentCore Code Interpreter](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/code-interpreter-tool.html)
- [E2B-Dokumentation](https://docs.e2b.dev/)
- [Modal Sandboxes](https://modal.com/docs/guide/sandboxes)

## Quellen zur Einordnung

- [Dynamic sessions in Azure Container Apps](https://learn.microsoft.com/en-us/azure/container-apps/sessions)
- [Even simpler to Safely Execute AI-generated Code with Azure Container Apps Dynamic Sessions | Microsoft Community Hub](https://techcommunity.microsoft.com/blog/appsonazureblog/even-simpler-to-safely-execute-ai-generated-code-with-azure-container-apps-dynam/4499795)
- [How-to add an MCP tool to your Azure Foundry agent using dynamic sessions on Azure Container Apps | Microsoft Community Hub](https://techcommunity.microsoft.com/blog/appsonazureblog/how-to-add-an-mcp-tool-to-your-azure-foundry-agent-using-dynamic-sessions-on-azu/4468844)
