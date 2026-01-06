// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {AgentBudgetManager} from "../src/AgentBudgetManager.sol";

contract AgentBudgetManagerTest {
    AgentBudgetManager public budgetManager;
    MockERC20 public token;
    MockERC20 public token2;

    AgentActor public agent;
    RouterActor public router;
    address public provider1 = address(0x3);
    address public provider2 = address(0x4);

    uint256 constant DAILY_LIMIT = 1 ether;
    uint32 constant ONE_DAY = 86400;

    constructor() {
        budgetManager = new AgentBudgetManager();
        token = new MockERC20();
        token2 = new MockERC20();
        agent = new AgentActor();
        router = new RouterActor();

        // Authorize router
        budgetManager.setAuthorizedRouter(address(router), true);
    }

    function testSetBudget() public {
        agent.setBudget(budgetManager, DAILY_LIMIT, ONE_DAY, true);

        AgentBudgetManager.Budget memory budget = budgetManager.getBudgetStatus(
            address(agent)
        );
        require(budget.limit == DAILY_LIMIT, "limit set");
        require(budget.windowSeconds == ONE_DAY, "window set");
        require(budget.enforceHard, "hard enforcement");
        require(budget.active, "budget active");
    }

    function testRecordSpendWithinLimit() public {
        agent.setBudget(budgetManager, DAILY_LIMIT, ONE_DAY, true);

        bool allowed = router.recordSpend(
            budgetManager,
            address(agent),
            0.5 ether,
            address(token)
        );
        require(allowed, "spend allowed");

        AgentBudgetManager.Budget memory budget = budgetManager.getBudgetStatus(
            address(agent)
        );
        require(budget.spent == 0.5 ether, "spent recorded");
    }

    function testHardLimitEnforcement() public {
        agent.setBudget(budgetManager, DAILY_LIMIT, ONE_DAY, true);

        router.recordSpend(
            budgetManager,
            address(agent),
            0.8 ether,
            address(token)
        );

        // Try to exceed limit - should fail
        bool allowed = router.recordSpend(
            budgetManager,
            address(agent),
            0.5 ether,
            address(token)
        );
        require(!allowed, "hard limit enforced");
    }

    function testSoftLimitWarning() public {
        agent.setBudget(budgetManager, DAILY_LIMIT, ONE_DAY, false);

        router.recordSpend(
            budgetManager,
            address(agent),
            0.8 ether,
            address(token)
        );

        // Exceed limit - should allow with soft enforcement
        bool allowed = router.recordSpend(
            budgetManager,
            address(agent),
            0.5 ether,
            address(token)
        );
        require(allowed, "soft limit allows");
    }

    function testBudgetReset() public {
        agent.setBudget(budgetManager, DAILY_LIMIT, ONE_DAY, true);

        router.recordSpend(
            budgetManager,
            address(agent),
            0.8 ether,
            address(token)
        );

        // Fast forward past reset time (simulated by admin reset for testing)
        budgetManager.adminResetBudget(address(agent));

        // Should be able to spend again
        bool allowed = router.recordSpend(
            budgetManager,
            address(agent),
            0.9 ether,
            address(token)
        );
        require(allowed, "budget reset allows new spend");

        AgentBudgetManager.Budget memory budget = budgetManager.getBudgetStatus(
            address(agent)
        );
        require(budget.spent == 0.9 ether, "only new spend counted");
    }

    function testPortfolioTracking() public {
        agent.setBudget(budgetManager, DAILY_LIMIT * 2, ONE_DAY, false);

        router.recordSpend(
            budgetManager,
            address(agent),
            0.3 ether,
            address(token)
        );
        router.recordSpend(
            budgetManager,
            address(agent),
            0.2 ether,
            address(token2)
        );
        router.recordSpend(
            budgetManager,
            address(agent),
            0.1 ether,
            address(token)
        );

        AgentBudgetManager.TokenBalance[] memory portfolio = budgetManager
            .getPortfolio(address(agent));
        require(portfolio.length == 2, "two tokens tracked");

        bool foundToken1 = false;
        bool foundToken2 = false;

        for (uint256 i = 0; i < portfolio.length; i++) {
            if (portfolio[i].token == address(token)) {
                require(portfolio[i].totalSpent == 0.4 ether, "token1 total");
                require(portfolio[i].transactionCount == 2, "token1 count");
                foundToken1 = true;
            } else if (portfolio[i].token == address(token2)) {
                require(portfolio[i].totalSpent == 0.2 ether, "token2 total");
                require(portfolio[i].transactionCount == 1, "token2 count");
                foundToken2 = true;
            }
        }

        require(foundToken1 && foundToken2, "both tokens found");
    }

    function testProviderBlacklist() public {
        address[] memory providers = new address[](1);
        providers[0] = provider1;

        agent.setProviderBlacklist(budgetManager, providers, true);

        require(
            !budgetManager.isProviderAllowed(address(agent), provider1),
            "provider1 blacklisted"
        );
        require(
            budgetManager.isProviderAllowed(address(agent), provider2),
            "provider2 allowed"
        );
    }

    function testNoBudgetAllowsAllSpends() public {
        bool allowed = router.recordSpend(
            budgetManager,
            address(agent),
            100 ether,
            address(token)
        );
        require(allowed, "no budget allows all");
    }

    function testDeactivateBudget() public {
        agent.setBudget(budgetManager, DAILY_LIMIT, ONE_DAY, true);
        agent.deactivateBudget(budgetManager);

        bool allowed = router.recordSpend(
            budgetManager,
            address(agent),
            10 ether,
            address(token)
        );
        require(allowed, "deactivated budget allows all");
    }
}

contract MockERC20 {
    string public name = "Mock Token";
    string public symbol = "MOCK";
    uint8 public decimals = 18;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 value) external {
        balanceOf[to] += value;
    }

    function transfer(address to, uint256 value) external returns (bool) {
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        return true;
    }

    function transferFrom(
        address from,
        address to,
        uint256 value
    ) external returns (bool) {
        allowance[from][msg.sender] -= value;
        balanceOf[from] -= value;
        balanceOf[to] += value;
        return true;
    }
}

contract AgentActor {
    function setBudget(
        AgentBudgetManager manager,
        uint256 limit,
        uint32 window,
        bool hard
    ) external {
        manager.setBudget(limit, window, hard);
    }

    function deactivateBudget(AgentBudgetManager manager) external {
        manager.deactivateBudget();
    }

    function setProviderBlacklist(
        AgentBudgetManager manager,
        address[] memory providers,
        bool blacklisted
    ) external {
        manager.setProviderBlacklist(providers, blacklisted);
    }
}

contract RouterActor {
    function recordSpend(
        AgentBudgetManager manager,
        address agent,
        uint256 amount,
        address token
    ) external returns (bool) {
        return manager.checkAndRecordSpend(agent, amount, token);
    }
}
