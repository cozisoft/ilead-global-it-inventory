export const QUESTIONS = [
  "Nom de l'outil", "À quoi sert-il ?", "Qui l'utilise ?", "Est-il encore utilisé ?",
  "À quelle fréquence ?", "Est-il payant ?", "Qui paie ou gère l'abonnement ?",
  "Connaissez-vous son coût ?", "Type de paiement", "Coût (montant en USD)",
  "Comment y accédez-vous ?", "Contient-il des informations importantes ou confidentielles ?",
  "Que se passerait-il si cet outil ne fonctionnait plus ?", "Souhaitez-vous le conserver ?", "Remarque"
];
export const OPTIONS: Record<number,string[]> = {
  2:["Toute l'équipe","Une partie de l'équipe","Une seule personne","Autre","Je ne sais pas"],
  3:["Oui","Non","Je ne sais pas"],
  4:["Tous les jours","Plusieurs fois par semaine","Une fois par semaine","Quelques fois par mois","Rarement","Je ne sais pas"],
  5:["Oui","Non","Je ne sais pas"],
  7:["Oui","Non","Je ne sais pas"],
  8:["Abonnement mensuel","Abonnement annuel","Paiement unique","Gratuit","Je ne sais pas"],
  10:["En ligne / navigateur","Application installée","Compte professionnel","Autre","Je ne sais pas"],
  11:["Oui","Non","Je ne sais pas"],
  12:["Arrêt du travail","Retard","Solution alternative disponible","Impact limité","Je ne sais pas"],
  13:["Oui","Non","À évaluer","Je ne sais pas"]
};
export type ToolRow = { id:string; values:string[] };
export const monthlyCost = (type:string, amount:string) => {
  const n=Number(amount); if(!amount || !Number.isFinite(n) || n<0) return 0;
  const t=(type||'').toLowerCase();
  if(t.includes('gratuit')) return 0;
  if(t.includes('annuel')) return Math.round(n/12*100)/100;
  if(t.includes('unique')) return 0;
  return n;
};
