# 1. Étape de build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /app

# On copie d'abord tous les dossiers de projets pour que .NET puisse analyser les dépendances
COPY StockLine.Domain/ ./StockLine.Domain/
COPY StockLine.Application/ ./StockLine.Application/
COPY StockLine.Infrastructure/ ./StockLine.Infrastructure/
COPY StockLine.Api/ ./StockLine.Api/

# On demande explicitement de restaurer le projet de l'API (il restaurera les autres tout seul)
RUN dotnet restore StockLine.Api/StockLine.Api.csproj

# On se positionne dans le dossier de l'API pour compiler et publier
WORKDIR /app/StockLine.Api
RUN dotnet publish StockLine.Api.csproj -c Release -o /app/publish

# 2. Étape d'exécution (Le reste ne bouge pas)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .

EXPOSE 8080
ENTRYPOINT ["dotnet", "StockLine.Api.dll"]
