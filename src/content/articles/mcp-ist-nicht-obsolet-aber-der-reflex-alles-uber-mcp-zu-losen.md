---
author: "Ralf Richter"
title: "Ist MCP obsolete? Nein – aber der universelle Einsatz ist es"
description: "MCP bleibt ein sinnvoller Anschlussstandard für Tools und Datenquellen. Überholt wirkt vielmehr die Vorstellung, jede KI-Anbindung müsse über dieselbe Kommunikations- und Laufzeitschicht erfolgen. Direkte APIs, Browserzugriffe, isolierte Codeausführung und MCP lösen unterschiedliche Probleme."
takeaway: "Prüfe für jede benötigte Fähigkeit, welcher Weg am besten passt: direkter API-Aufruf, Browserzugriff, Code in einer kontrollierten Sandbox oder ein standardisierter MCP-Anschluss. Entscheide nach Einfachheit und Zuverlässigkeit – und setze MCP dort ein, wo seine Standardisierung echten Integrationsaufwand spart."
audience: "Alle"
topics: ["Praxis","Architektur"]
publishedAt: "2026-12-19"
status: "published"
---

![Links überfüllter Kontext, rechts ein Agent, der über eine MCP-CLI gezielt ein passendes Tool auswählt.](/media/mcp-ist-nicht-obsolet-aber-der-reflex-alles-uber-mcp-zu-losen-6ee1dab5c8c82f227950.png)

## Das Model Context Protokoll (MCP)

Das Model Context Protocol (MCP) ist ein einheitlicher Standard, mit dem KI-Modelle direkt und sicher auf externe Datenquellen und Tools zugreifen können – quasi wie ein USB-C-Anschluss für Künstliche Intelligenz.

Vor dem MCP war eine KI oft in ihrem eigenen Chat-Fenster „eingesperrt“. Wollte man, dass sie E-Mails liest, Kalender prüft oder auf Firmendaten zugreift, musste für jede App und jedes KI-Modell eine eigene, komplizierte Schnittstelle programmiert werden.

## Die Provokation trifft den falschen Gegner

Ist MCP obsolete? Die zugespitzte Frage war für mich vor allem ein Mittel, um den massiven Einsatz des Protokolls für praktisch jede KI-Anbindung infrage zu stellen. Die nüchterne Antwort lautet inzwischen: MCP ist nicht obsolet. Fragwürdig ist vielmehr die Architekturentscheidung, das Protokoll unabhängig von Aufgabe, Systemlandschaft und benötigten Fähigkeiten zum universellen Standardweg zu erklären.

MCP kann einen gemeinsamen Vertrag zwischen Agenten und Diensten schaffen. Eine CLI führt dagegen Befehle aus, während andere Mechanismen beispielsweise eine Benutzeroberfläche bedienen oder den Ablauf einer Aufgabe beschreiben. Diese Komponenten liegen nicht zwangsläufig im Wettbewerb, sondern erfüllen unterschiedliche Funktionen und können miteinander kombiniert werden.



![Der Flaschenhals - mehr tokens - mehr Wartezeit, weniger Platz fürs denken](/media/mcp-ist-nicht-obsolet-aber-der-reflex-alles-uber-mcp-zu-losen-44cc75aa0876a90d52cc.png)

## Das Protokoll ist nicht die gesamte Laufzeit

Der Aufwand einer Integration endet nicht beim Anschluss eines Servers. Ein Agent muss geeignete Tools auswählen, Schemas verarbeiten, Aufrufe formulieren und Ergebnisse in seinen Arbeitsablauf einordnen. Werden viele vollständige Tool-Beschreibungen vorsorglich in den Kontext geladen, kann diese Nutzung unnötig schwergewichtig werden. Bedarfsgesteuerte Auswahl ist deshalb interessant – sie ist jedoch eine mögliche Nutzungsweise des Anschlusses und kein Ersatz für das Protokoll selbst.

Auch die Gegenüberstellung von MCP und Sandbox greift zu kurz. Anthropic beschreibt eine Architektur, in der Agenten in kontrollierten Sandboxes arbeiten und zugleich private MCP-Server erreichen. Microsoft stellt isolierte Sitzungen ebenfalls über MCP bereit. In beiden Herstellerangeboten befinden sich Ausführungsumgebung und Kommunikationsstandard auf unterschiedlichen Architekturebenen.

## Die Schnittstelle muss zur Aufgabe passen

Für einen bekannten, stabilen Ablauf kann ein direkter API-Aufruf die klarere Lösung sein. Müssen Informationen aus einer veränderlichen Weboberfläche beschafft werden, kann ein Browserzugriff besser passen. Für flexible Berechnungen oder Transformationen bietet sich Code in einer isolierten Umgebung an. MCP spielt seine Stärke dort aus, wo unterschiedliche Dienste mehreren Agenten oder Clients über einen gemeinsamen Vertrag angeboten werden sollen.

Ein gemeinsamer Vertrag nimmt uns die Prüfung der konkreten Integration nicht ab. Transport, Authentifizierung, Host-Unterstützung und tatsächliches Tool-Verhalten können sich unterscheiden. Standardisierung ist daher ein Architekturvorteil, aber kein automatisches Versprechen, dass jede Kombination ohne zusätzliche Anpassung funktioniert.

## Bedarfsgesteuert statt pauschal

Auch bei MCP muss nicht jedes vollständige Schema ständig verfügbar sein. Ein Harness kann Werkzeuge schrittweise auswählen, Detailinformationen nur bei Bedarf einholen und anschließend gezielt aufrufen. Ob diese Organisation tatsächlich Kontext, Schritte oder Laufzeit spart, hängt jedoch vom Agenten, seinen Anweisungen, der Konfiguration und dem Aufgabenprofil ab. Aus einem möglichen Optimierungsmuster folgt keine allgemeine Effizienzgarantie.

Die bessere Leitfrage lautet deshalb nicht: MCP oder kein MCP? Für jede Fähigkeit sollte entschieden werden, welcher Zugang zuverlässig, kontrollierbar und möglichst einfach ist. MCP bleibt wertvoll, wenn Austauschbarkeit und ein gemeinsamer Anschluss wichtig sind. Wo dieser Nutzen nicht benötigt wird, können direkte APIs, Browserzugriffe oder isolierte Codeausführung die passendere Architektur bilden.

## Wie gehen Hersteller mit dem Thema um?
Sie gehen ähnliche aber doch unterschiedliche Wege um sich dem Problem zu nähern.

## Anthropic 

Anthropic setzt bei der Tool-Nutzung an: Statt alle MCP-Tool-Schemas und Zwischenergebnisse in den Modellkontext zu laden, kann der Agent passende Tools bei Bedarf suchen und mehrere Aufrufe in Code orchestrieren. Der Code verarbeitet Daten und gibt dem Modell nur die relevanten Ergebnisse zurück. So soll weniger Kontext verbraucht und weniger Arbeitsschritte einzeln durchs Modell geführt werden.



![Eine Darstellung des von Anthropic beschriebenen Weg für den Umgang mit MCP](/media/mcp-ist-nicht-obsolet-aber-der-reflex-alles-uber-mcp-zu-losen-4faf509f6a65391063f3.png)

## Microsoft

Microsoft zeigt zwei getrennte Wege, um Engpässe bei der Arbeit mit MCP-Tools und Agenten zu verringern. Mit der MCP-CLI kann ein Agent verfügbare Tools suchen, bei Bedarf das Schema eines passenden Tools abrufen und es dann aufrufen. So muss er nicht von Anfang an alle vollständigen Tool-Schemas im Kontext haben. Welche Schritte der Agent tatsächlich nutzt, hängt von seiner Konfiguration ab.
MCP-CLI verringert vor allem den Tool-Schema-Ballast im Modellkontext.

Dynamic Sessions adressieren den Ausführungsaufwand: Der Agent sendet generierten Code über den plattformverwalteten MCP-Endpunkt an eine isolierte Azure-Sitzung. Dort läuft der Code; zurück kommt das Ergebnis. Die CLI und Dynamic Sessions sind dabei keine automatisch integrierte Gesamtlösung: Die CLI hilft bei der gezielten Tool-Nutzung, während Dynamic Sessions eine Sandbox samt MCP-Kommunikationsweg für Codeausführung bereitstellen. 
Dynamic Sessions verringern vor allem den Aufwand, generierten Code und umfangreiche Verarbeitung durch den Modellkontext laufen zu lassen.



![Eine Darstellung, wie Microsoft das Thema MCP betrachtet \(Azure Dynamic Sessions\)](/media/mcp-ist-nicht-obsolet-aber-der-reflex-alles-uber-mcp-zu-losen-f0ecd05ad03aa4af5053.png)

Einer der beiden Wege, die Microsoft für diese Herausforderung anbietet.

## Gegenüberstellung der Ansätze

Der wichtigste Punkt beim Vergleich: Anthropic bündelt Tool-Suche und Code-Orchestrierung in Claude; Microsofts Beispiele sind zwei eigenständige Werkzeuge – eine CLI für die Tool-Auswahl und Azure Dynamic Sessions für isolierte Code-Ausführung. Sie lösen also nicht genau dasselbe Problem.

| Ansatz | Welchen Engpass adressiert er? | Vorteile | Nachteile und passender Einsatz |
|---|---|---|---|
| **Anthropic: Tool Search** | Zu viele Tool-Schemas im Modellkontext | Claude lädt Werkzeuge bei Bedarf nach. Anthropic empfiehlt den Ansatz vor allem bei größeren Tool-Bibliotheken; die Suche fügt allerdings einen zusätzlichen Schritt hinzu. | Bei wenigen oder ständig genutzten Tools kann der Suchschritt unnötig sein. Passend, wenn viele Tools verfügbar sind, aber pro Aufgabe nur einige relevant sind.  |
| **Anthropic: Programmatic Tool Calling** | Viele aufeinanderfolgende Tool-Aufrufe und große Zwischenergebnisse im Modellkontext | Claude orchestriert Aufrufe mit Code und kann Daten filtern oder zusammenfassen, bevor sie ins Modell zurückgehen. | Braucht Code-Ausführung und zusätzliche Konfiguration. Für einen einfachen einzelnen Tool-Aufruf oft zu aufwendig; passend für mehrstufige Abläufe, große Datenmengen und parallele Aufrufe.  |
| **Microsoft: MCP-CLI** | Tool-Auswahl aus vielen MCP-Funktionen | Der Agent kann Tools auflisten oder durchsuchen, ein einzelnes Schema ansehen und dann den Aufruf ausführen. Die CLI ersetzt das MCP-Protokoll nicht. | Der Agent muss die CLI-Schritte selbst sinnvoll einsetzen; es ist keine Sandbox für generierten Code. Passend, wenn ein Agent Zugriff auf viele MCP-Tools hat, aber je Aufgabe nur wenige braucht.  |
| **Microsoft: Azure Dynamic Sessions** | Ausführung generierten Codes und Verarbeitung von Daten außerhalb des Modellkontexts | Python oder Shell laufen in isolierten Sitzungen; Azure stellt dafür einen MCP-Endpunkt bereit. | Löst nicht die Auswahl aus vielen Tool-Schemas. Es bringt Azure-Bereitstellung und Schlüsselverwaltung mit sich; der MCP-Schlüssel gilt für den ganzen Session Pool. Passend, wenn generierter Code sicher ausgeführt werden soll.  |

Einordnung: Anthropic bietet in Claude eine integrierte Strategie: Suche reduziert den Schema-Ballast, Programmatic Tool Calling reduziert Modell-Roundtrips und Zwischenergebnisse.
Microsofts MCP-CLI ähnelt dem Suchteil; Dynamic Sessions adressieren die Code-Ausführung und Sandbox. Die beiden Microsoft-Ansätze können in einer Architektur kombiniert werden, sind aber nicht automatisch miteinander verdrahtet.

## Faustregel

Viele Tools, wenige pro Aufgabe → Tool Search oder MCP-CLI. Viele Verarbeitungsschritte oder große Zwischenergebnisse → Programmatic Tool Calling. Generierter Code muss isoliert laufen → Dynamic Sessions. Für kleine, direkte Abläufe kann ein normaler einzelner Tool-Aufruf die einfachste Lösung sein.

## Ausblick

Wie Du selbst eine Azure Dynamic Session einmal testen kannst erkläre ich in einem Folge Artikel Schritt für Schritt. Azure Dynamic Sessions sind auf jeden Fall einen Blick wert.
Der plattformverwaltete MCP-Server für Dynamic Sessions ist derzeit als Preview dokumentiert. API-Versionen und Einstellungen können sich ändern. Folge bei Abweichungen dem aktuellen Microsoft Learn Tutorial: [Use MCP with dynamic sessions (Python)](https://learn.microsoft.com/en-us/azure/container-apps/sessions-tutorial-python-mcp).



![Der zweite von Microsoft vorgestellte weg, wie mcp-cli aussehen könnte](/media/mcp-ist-nicht-obsolet-aber-der-reflex-alles-uber-mcp-zu-losen-912d3b9f816789dfb9f7.png)

Der zweite von Microsoft vorgestellte weg, wie mcp-cli aussehen könnte

## Quellen zur Einordnung

- [AI Agent Tools: Skills, MCP, CLI & Computer Use](https://jannikreinhard.com/skills-mcp-cli-computer-use-mapping-the-ai-tooling-surface-in-2026/)
- [New in Claude Managed Agents: self-hosted sandboxes and MCP tunnels](https://claude.com/de/resources/articles/claude-managed-agents-updates)
- [Even simpler to Safely Execute AI-generated Code with Azure Container Apps Dynamic Sessions | Microsoft Community Hub](https://techcommunity.microsoft.com/blog/appsonazureblog/even-simpler-to-safely-execute-ai-generated-code-with-azure-container-apps-dynam/4499795)
