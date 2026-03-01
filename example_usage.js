/**
 * Example Usage for Poker Decision Engine - Version E
 * This demonstrates how to integrate and use the solver-level poker engine
 */

const PokerEngine = require('./poker_engine_e');

// Create an instance of the engine
const pokerEngine = new PokerEngine();

async function exampleUsage() {
    console.log('=== Poker Decision Engine - Version E Example ===\n');
    
    // Example 1: Analyzing a specific hand scenario
    console.log('Example 1: Analyzing pocket Aces on a dangerous board');
    
    const scenario1 = {
        holeCards: ['Ac', 'Ad'],           // Pocket Aces
        boardCards: ['2d', '3d', '5d', '6d', '7c'],  // Straight and flush possible
        position: 'BTN',                   // Button position
        stackDepth: 75,                    // 75bb effective stacks
        potSize: 8,                        // Current pot size
        betSize: 3,                        // Villain's bet size
        villainRange: ['JJ', 'QQ', 'KK', 'AA', 'AKs', 'AKo', 'AQs', 'AQo'],  // Villain's likely range
        villainStats: {                    // Villain's playing stats
            bluffFrequency: 0.15,
            foldFrequency: 0.45,
            aggression: 'MEDIUM'
        }
    };

    try {
        const result = await pokerEngine.analyzePosition(scenario1);
        
        console.log('\n--- ANALYSIS RESULTS ---');
        console.log('Hand Strength:', result.handAnalysis.handType);
        console.log('Board Texture:', result.boardTexture.description);
        console.log('Danger Level:', Math.round(result.boardTexture.dangerLevel * 100) + '%');
        console.log('Range Equity:', Math.round(result.rangeEquity.totalEquity * 100) + '%');
        
        console.log('\n--- DECISION RECOMMENDATIONS ---');
        console.log('GTO Output:');
        console.log(`  Action: ${result.gto.action}`);
        console.log(`  Expected Value: ${result.gto.expectedValue.toFixed(2)} BB`);
        console.log(`  Reason: ${result.gto.reason}`);
        console.log(`  Confidence: ${(result.gto.confidence * 100).toFixed(0)}%`);
        
        console.log('\nExploitative Output:');
        console.log(`  Action: ${result.exploitative.action}`);
        console.log(`  Reason: ${result.exploitative.reason}`);
        
        console.log('\nAdaptive Output:');
        console.log(`  Action: ${result.adaptive.action}`);
        console.log(`  Reason: ${result.adaptive.reason}`);
        
        console.log('\n--- EV CALCULATIONS ---');
        Object.entries(result.evCalculations).forEach(([action, ev]) => {
            if (isNaN(ev)) return; // Skip invalid calculations
            console.log(`${action}: ${ev.toFixed(2)} BB`);
        });
        
    } catch (error) {
        console.error('Error analyzing position:', error);
    }
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Example 2: Another scenario with drawing hand
    console.log('Example 2: Analyzing a drawing hand situation');
    
    const scenario2 = {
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
    };

    try {
        const result = await pokerEngine.analyzePosition(scenario2);
        
        console.log('\n--- ANALYSIS RESULTS ---');
        console.log('Hand Strength:', result.handAnalysis.handType);
        console.log('Draws Detected:', result.handAnalysis.draws.length > 0 ? 
                   result.handAnalysis.draws.map(d => d.type).join(', ') : 'None');
        console.log('Board Texture:', result.boardTexture.description);
        console.log('Range Equity:', Math.round(result.rangeEquity.totalEquity * 100) + '%');
        
        console.log('\n--- DECISION RECOMMENDATIONS ---');
        console.log('GTO Output:');
        console.log(`  Action: ${result.gto.action}`);
        console.log(`  Expected Value: ${result.gto.expectedValue.toFixed(2)} BB`);
        console.log(`  Reason: ${result.gto.reason}`);
        
        console.log('\nExploitative Output:');
        console.log(`  Action: ${result.exploitative.action}`);
        console.log(`  Reason: ${result.exploitative.reason}`);
        
        console.log('\nAdaptive Output:');
        console.log(`  Action: ${result.adaptive.action}`);
        console.log(`  Reason: ${result.adaptive.reason}`);
        
    } catch (error) {
        console.error('Error analyzing position:', error);
    }
    
    console.log('\n=== Engine Features Summary ===');
    console.log('• Range vs Range Equity Calculation');
    console.log('• GTO, Exploitative, and Adaptive Outputs');
    console.log('• Board Texture Analysis');
    console.log('• Opponent Modeling');
    console.log('• EV Calculations for all actions');
    console.log('• Monte Carlo Simulation (50k+ iterations)');
    console.log('• Blocker Logic');
    console.log('• Draw Detection');
    console.log('• Performance optimized (< 10 seconds per hand)');
}

// Run the example
exampleUsage().catch(console.error);

module.exports = PokerEngine;