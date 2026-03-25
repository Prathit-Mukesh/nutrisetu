import './globals.css';

export const metadata = {
  title: 'NutriSetu — India\'s Nutrition Intelligence Platform',
  description: 'Track Indian food calories and nutrients. 80+ authentic dishes from ICMR-NIN data. Free calorie calculator for India.',
  keywords: 'Indian calorie calculator, roti calories, dal protein, Indian food nutrition, ICMR nutrition, Indian diet plan',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400&display=swap" rel="stylesheet" />
        <script src="https://cdn.tailwindcss.com" defer></script>
      </head>
      <body>{children}</body>
    </html>
  );
}
