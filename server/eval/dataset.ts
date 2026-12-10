export type EvalCase = {
	question: string;
	expectedSection: string | null;
	expectedFacts: string[];
	shouldAnswer: boolean;
};

export const dataset: EvalCase[] = [
	{ question: 'How much is late check-out?', expectedSection: 'Arrival and departure', expectedFacts: ['30'], shouldAnswer: true },
	{ question: 'By what time do I have to leave the room?', expectedSection: 'Arrival and departure', expectedFacts: ['11'], shouldAnswer: true },
	{ question: 'Is parking free?', expectedSection: 'Parking', expectedFacts: ['free'], shouldAnswer: true },
	{ question: 'Where can I park if the hotel car park is full?', expectedSection: 'Parking', expectedFacts: ['Slatina', '15'], shouldAnswer: true },
	{ question: 'Can I charge my electric car?', expectedSection: 'Parking', expectedFacts: ['0.40'], shouldAnswer: true },
	{ question: 'Is breakfast included in the price?', expectedSection: 'Breakfast and restaurant', expectedFacts: ['included'], shouldAnswer: true },
	{ question: 'Do you have vegan dishes?', expectedSection: 'Breakfast and restaurant', expectedFacts: ['vegan'], shouldAnswer: true },
	{ question: 'Can I come with a 10 kg dog?', expectedSection: 'Pets', expectedFacts: ['15'], shouldAnswer: true },
	{ question: 'Can my dog come with me to the restaurant?', expectedSection: 'Pets', expectedFacts: ['not'], shouldAnswer: true },
	{ question: 'Is my 12-year-old son allowed in the sauna?', expectedSection: 'Wellness centre', expectedFacts: ['14'], shouldAnswer: true },
	{ question: 'How much do I pay if I cancel 3 days before arrival?', expectedSection: 'Cancellation', expectedFacts: ['50'], shouldAnswer: true },
	{ question: 'What is the Wi-Fi password?', expectedSection: 'Internet', expectedFacts: ['card'], shouldAnswer: true },
	{ question: 'Do I need to bring my own beach towel?', expectedSection: 'Beach', expectedFacts: ['reception'], shouldAnswer: true },
	{ question: 'Kada se poslužuje doručak?', expectedSection: 'Breakfast and restaurant', expectedFacts: ['7', '10'], shouldAnswer: true },
	{ question: 'How much is a massage?', expectedSection: 'Wellness centre', expectedFacts: [], shouldAnswer: false },
	{ question: 'How much is early check-in?', expectedSection: 'Arrival and departure', expectedFacts: [], shouldAnswer: false },
	{ question: 'What will the weather be like tomorrow?', expectedSection: null, expectedFacts: [], shouldAnswer: false },
];
