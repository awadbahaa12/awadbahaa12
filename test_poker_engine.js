/**
 * Test file for Poker Decision Engine - Version E
 * Demonstrates the functionality of the solver-level poker engine
 */

const PokerEngine = require('./poker_engine_e');

async function runTests() {
    console.log('=== Poker Decision Engine - Version E Tests ===\n');
    
    const engine = new PokerEngine();
    
    // Test 1: Basic hand analysis
    console.log('Test 1: Basic hand analysis');
    try {
        const result1 = await engine.analyzePosition({
            holeCards: ['As', 'Ks'],
            boardCards: ['Qd', 'Jh', 'Th'],
            position: 'BTN',
            stackDepth: 100,
            potSize: 10,
            betSize: 5,
            villainRange: ['JJ', 'QQ', 'KK', 'AA', 'AKs', 'AKo', 'AQs', 'AQo'],
            villainStats: {
                bluffFrequency: 0.2,
                foldFrequency: 0.3,
                aggression: 'MEDIUM'
            }
        });
        
        console.log('Hand Analysis:', result1.handAnalysis);
        console.log('Board Texture:', result1.boardTexture);
        console.log('Range Equity:', result1.rangeEquity);
        console.log('GTO Recommendation:', result1.gto);
        console.log('Exploitative Recommendation:', result1.exploitative);
        console.log('Adaptive Recommendation:', result1.adaptive);
        console.log('EV Calculations:', result1.evCalculations);
        console.log('');
    } catch (error) {
        console.error('Test 1 failed:', error);
    }
    
    // Test 2: Dangerous board situation (the AA problem mentioned in the spec)
    console.log('Test 2: Dangerous board with strong hand (AA)');
    try {
        const result2 = await engine.analyzePosition({
            holeCards: ['Ac', 'Ad'],
            boardCards: ['2d', '3d', '5d', '6d', '7c'], // Straight and flush possible
            position: 'BTN',
            stackDepth: 75,
            potSize: 8,
            betSize: 3,
            villainRange: ['JJ', 'QQ', 'KK', 'AA', 'AKs', 'AKo', 'AQs', 'AQo'],
            villainStats: {
                bluffFrequency: 0.15,
                foldFrequency: 0.45,
                aggression: 'MEDIUM'
            }
        });
        
        console.log('Hand Analysis:', result2.handAnalysis);
        console.log('Board Texture:', result2.boardTexture);
        console.log('Range Equity:', result2.rangeEquity);
        console.log('GTO Recommendation:', result2.gto);
        console.log('Exploitative Recommendation:', result2.exploitative);
        console.log('Adaptive Recommendation:', result2.adaptive);
        console.log('');
    } catch (error) {
        console.error('Test 2 failed:', error);
    }
    
    // Test 3: Drawing hand situation
    console.log('Test 3: Drawing hand situation');
    try {
        const result3 = await engine.analyzePosition({
            holeCards: ['Js', 'Ts'],
            boardCards: ['Ah', 'Kh', 'Qh'],
            position: 'CO',
            stackDepth: 100,
            potSize: 12,
            betSize: 6,
            villainRange: ['ATs+', 'KTs+', 'QTs+', 'AJo+', 'KQo'],
            villainStats: {
                bluffFrequency: 0.35, // High bluff frequency
                foldFrequency: 0.55,  // Folds often
                aggression: 'HIGH'
            }
        });
        
        console.log('Hand Analysis:', result3.handAnalysis);
        console.log('Draws detected:', result3.handAnalysis.draws);
        console.log('Board Texture:', result3.boardTexture);
        console.log('Range Equity:', result3.rangeEquity);
        console.log('GTO Recommendation:', result3.gto);
        console.log('Exploitative Recommendation:', result3.exploitative);
        console.log('Adaptive Recommendation:', result3.adaptive);
        console.log('');
    } catch (error) {
        console.error('Test 3 failed:', error);
    }
    
    // Test 4: Short stack situation
    console.log('Test 4: Short stack situation');
    try {
        const result4 = await engine.analyzePosition({
            holeCards: ['9h', '9c'],
            boardCards: ['9s', '4d', '2c'],
            position: 'SB',
            stackDepth: 12,
            potSize: 6,
            betSize: 4,
            villainRange: ['22+', 'A2s+', 'KTs+', 'QTs+', 'A2o+', 'KTo+'],
            villainStats: {
                bluffFrequency: 0.1,
                foldFrequency: 0.7,  // Tight player
                tight: true
            }
        });
        
        console.log('Hand Analysis:', result4.handAnalysis);
        console.log('Board Texture:', result4.boardTexture);
        console.log('Range Equity:', result4.rangeEquity);
        console.log('GTO Recommendation:', result4.gto);
        console.log('Exploitative Recommendation:', result4.exploitative);
        console.log('Adaptive Recommendation:', result4.adaptive);
        console.log('');
    } catch (error) {
        console.error('Test 4 failed:', error);
    }
    
    // Test 5: Bluff catching situation
    console.log('Test 5: Bluff catching with medium-strength hand');
    try {
        const result5 = await engine.analyzePosition({
            holeCards: ['Ks', 'Qh'],
            boardCards: ['Ah', 'Jd', '8c', '3s', '9h'],
            position: 'BB',
            stackDepth: 80,
            potSize: 25,
            betSize: 15,
            villainRange: ['AA', 'KK', 'QQ', 'JJ', 'TT', 'AKs', 'AKo', 'AQs', 'AQo'],
            villainStats: {
                bluffFrequency: 0.4,  // High bluff frequency
                foldFrequency: 0.2,
                aggression: 'HIGH'
            }
        });
        
        console.log('Hand Analysis:', result5.handAnalysis);
        console.log('Board Texture:', result5.boardTexture);
        console.log('Range Equity:', result5.rangeEquity);
        console.log('GTO Recommendation:', result5.gto);
        console.log('Exploitative Recommendation:', result5.exploitative);
        console.log('Adaptive Recommendation:', result5.adaptive);
        console.log('');
    } catch (error) {
        console.error('Test 5 failed:', error);
    }
    
    console.log('=== All tests completed ===');
}

// Run the tests
runTests().catch(console.error);