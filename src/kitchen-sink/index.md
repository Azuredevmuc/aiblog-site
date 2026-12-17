## Headings and paragraphs

Body text is set in Inter at a comfortable measure. This paragraph has **bold text**, *italic text*, ~~strikethrough~~, `inline code` and a [regular link](https://learn.microsoft.com/azure/). Long words such as Donaudampfschifffahrtsgesellschaftskapitän must not break the layout.

### A third-level heading

#### A fourth-level heading

##### A fifth-level heading

###### A sixth-level heading

## Lists

- An unordered item
- Another item with a nested list
  - Nested item one
  - Nested item two
- A last item

1. First step
2. Second step
3. Third step

- [x] Completed task
- [ ] Open task

## Callouts

> [!NOTE]
> Useful information that readers should know, even when skimming.

> [!TIP]
> Helpful advice for doing things better or more easily.

> [!IMPORTANT]
> Key information readers need to achieve their goal.

> [!WARNING]
> Urgent information that needs immediate attention.

> [!CAUTION]
> Advises about risks or negative outcomes of certain actions.

## Blockquote

> Typography establishes hierarchy before colour, borders or decoration are introduced.

## Code

```powershell
az group create --name rg-demo --location germanywestcentral
Get-AzResourceGroup | Where-Object { $_.Location -eq 'germanywestcentral' }
```

```bicep
param location string = resourceGroup().location
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'st${uniqueString(resourceGroup().id)}'
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
}
```

```yaml
name: ci
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
```

```json
{ "name": "somewhat[else]", "private": true, "version": 2 }
```

```ts
export const add = (a: number, b: number): number => a + b;
```

```sql
SELECT TOP 10 name FROM sys.tables ORDER BY create_date DESC;
```

```kusto
AzureDiagnostics
| where TimeGenerated > ago(1h)
| summarize count() by ResourceType
```

## Table

| Service | Tier | Monthly cost (EUR) |
|---|---|--:|
| Container Apps | Consumption | 12.40 |
| Key Vault | Standard | 0.03 |
| Storage | LRS, hot | 4.75 |

A wide table scrolls inside its own container:

| Column one | Column two | Column three | Column four | Column five | Column six | Column seven |
|---|---|---|---|---|---|---|
| A very long cell with `inline code` and a [link](https://example.com) | Another long value | More text | Even more text | Still more | Almost there | Done |

## Footnotes

A statement that needs a source.[^1]

[^1]: The footnote with an accessible backlink.

---

The end of the kitchen sink.
