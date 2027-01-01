import orders from './orders.json';
// The Work page and the Home feature share these project records.
export const projects=[
 {id:'social',type:'seo',service:'Marketing & SEO',name:'Search growth concept',
  location:'Illustrative project',copy:'A search-first campaign turns real queries into useful landing pages, clear content and measurable growth. The visual direction keeps every result tied to a business goal.',
  images:['https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=85','https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=85','https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?auto=format&fit=crop&w=1600&q=85','https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1600&q=85','https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1600&q=85'],alt:['SEO analytics dashboard with search growth','Search performance analytics chart','Laptop showing a search strategy','Team planning a content campaign','Marketing analytics workspace']},
 {id:'begood',type:'web',service:'Websites & software',name:'Control layer.',
  headline:'Software that fits the workflow',copy:'A responsive product surface connects the interface, the data and the deploy flow. Teams get a fast web experience they can extend without starting over.'},
 {id:'dental',type:'ai',service:'AI & automation',name:'Clinic booking concept',headline:'Booked after hours.',
  copy:'The reception desk is closed. A patient sends a message, picks a time and gets a confirmation. The assistant sends a reminder before the visit.',
  script:['Any check-ups free on Thursday?','I have 4 pm. Does that work?','Perfect, thank you!'],appointment:'Thursday, 4 pm'},
 {id:'orders',type:'data',service:'Data',name:'Sample order dataset',headline:'The November rush.',
  copy:'A fictional order dataset shows a seasonal rise in November. Compare order volume, completed deliveries and cancellations across the year.',
  year:2025,metrics:['Orders','Delivered','Cancelled'],values:orders},
 {id:'accounts',type:'security',service:'Cybersecurity',name:'Supplier payment security'}
];
