# WarmRoute

WarmRoute helps NGOs organise winter clothing donations and record family requirements.

## Team

The Rising Stars

- Frontend: Hiranmayee
- Backend, allocation and AWS integration: Siddanth

## Technology

- React
- TypeScript
- Vite
- Plain CSS

## Features

- Overview dashboard
- Inventory management
- Family requirement management
- Quantity validation
- Duplicate inventory prevention
- Protection for inventory used in family requests
- Priority family requests
- Responsive layout

## Run locally

Install Node.js first.

Open a terminal in the project folder and run:

    npm install
    npm run dev

Open the local address shown in the terminal.

## Build

    npm run build

The production files are generated in the `dist` folder.

## Project structure

    src/
      components/
        InventoryForm.tsx
        RequestForm.tsx
      data/
        demo.ts
      App.tsx
      types.ts
      App.css
      index.css
      main.tsx

## Current limitations

The app uses local React state and sample data. Changes reset when the page is refreshed.

Backend integration, allocation calculations and AWS connections are planned separately.