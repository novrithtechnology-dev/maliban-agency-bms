
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createLoadingSummary,
  getLoadingSummaryById,
  getLoadingSummaries,
  updateLoadingSummary,
  getLoadingSummaryOptions,
  getLoadingSummarySummary,
  postLoadingSummary,
} from "@/modules/loading-summary/loading-summary.repository";

import {
  createLoadingSummaryService,
  getLoadingSummariesService,
  getLoadingSummaryByIdService,
  updateLoadingSummaryService,
  getLoadingSummaryOptionsService,
  getLoadingSummarySummaryService,
  postLoadingSummaryService,
} from "@/modules/loading-summary/loading-summary.service";

import type {
  CreateLoadingSummaryInput,
  UpdateLoadingSummaryInput,
  LoadingSummaryListQuery,
} from "@/modules/loading-summary/loading-summary.types";

// ============================================
// MOCKS
// ============================================

vi.mock("@/modules/loading-summary/loading-summary.repository", () => ({
  createLoadingSummary: vi.fn(),
  getLoadingSummaryById: vi.fn(),
  getLoadingSummaries: vi.fn(),
  updateLoadingSummary: vi.fn(),
  getLoadingSummaryOptions: vi.fn(),
  getLoadingSummarySummary: vi.fn(),
  postLoadingSummary: vi.fn(),
}));

// ============================================
// TEST DATA
// ============================================

const loadingSummaryId = "550e8400-e29b-41d4-a716-446655440001";
const salesRepId = "550e8400-e29b-41d4-a716-446655440002";
const userId = "550e8400-e29b-41d4-a716-446655440003";

const createInput = {
  salesRepId,
  invoiceNumbers: "INV-001, INV-002",
  invoiceDate: new Date("2026-12-28"),
  remarks: "Test loading summary",
  items: [
    {
      productId: "550e8400-e29b-41d4-a716-446655440004",
      unitRate: 100,
      caseQuantity: 2,
      unitQuantity: 5,
      freeQuantity: 3,
      returnQuantity: 0,
      returnFreeQuantity: 0,
    },
  ],
} as CreateLoadingSummaryInput;

const updateInput = {
  remarks: "Updated loading summary",
} as UpdateLoadingSummaryInput;

const listQuery = {
  page: 1,
  limit: 10,
  status: "all",
} as LoadingSummaryListQuery;

const mockDraftSummary = {
  id: loadingSummaryId,
  summaryNumber: "LDS-00001",
  salesRepId,
  invoiceNumbers: "INV-001, INV-002",
  invoiceDate: new Date("2026-12-28"),
  totalSalesAmount: "25000",
  totalReturnAmount: "0",
  netSalesAmount: "25000",
  status: "DRAFT",
};

const mockPostedSummary = {
  ...mockDraftSummary,
  status: "POSTED",
};

// ============================================
// TESTS
// ============================================

describe("Loading Summary Service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // ============================================
  // CREATE
  // ============================================

  describe("createLoadingSummaryService", () => {
    it("creates a loading summary", async () => {
      vi.mocked(createLoadingSummary).mockResolvedValue(
        mockDraftSummary as never
      );

      const result = await createLoadingSummaryService(
        createInput,
        userId,
      );

      expect(result).toEqual(mockDraftSummary);

      expect(createLoadingSummary).toHaveBeenCalledWith(
        createInput,
        userId,
      );
    });

    it("propagates repository errors", async () => {
      vi.mocked(createLoadingSummary).mockRejectedValue(
        new Error("Loading Summary creation failed."),
      );

      await expect(
        createLoadingSummaryService(createInput, userId),
      ).rejects.toThrow("Loading Summary creation failed.");
    });
  });

  // ============================================
  // LIST
  // ============================================

  describe("getLoadingSummariesService", () => {
    it("returns loading summaries", async () => {
      const mockResult = {
        summaries: [mockDraftSummary],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };

      vi.mocked(getLoadingSummaries).mockResolvedValue(
        mockResult as never
          
      );

      const result = await getLoadingSummariesService(listQuery);

      expect(result).toEqual(mockResult);

      expect(getLoadingSummaries).toHaveBeenCalledWith(
        listQuery,
      );
    });

    it("returns an empty list when no summaries exist", async () => {
      const mockResult = {
        summaries: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        },
      };

      vi.mocked(getLoadingSummaries).mockResolvedValue(
        mockResult as Awaited<
          ReturnType<typeof getLoadingSummaries>
        >,
      );

      const result = await getLoadingSummariesService(listQuery);

      expect(result.summaries).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  // ============================================
  // GET BY ID
  // ============================================

  describe("getLoadingSummaryByIdService", () => {
    it("returns a loading summary by ID", async () => {
      vi.mocked(getLoadingSummaryById).mockResolvedValue(
        mockDraftSummary as never
      );

      const result = await getLoadingSummaryByIdService(
        loadingSummaryId,
      );

      expect(result).toEqual(mockDraftSummary);

      expect(getLoadingSummaryById).toHaveBeenCalledWith(
        loadingSummaryId,
      );
    });

    it("throws when loading summary does not exist", async () => {
      vi.mocked(getLoadingSummaryById).mockResolvedValue(null);

      await expect(
        getLoadingSummaryByIdService(loadingSummaryId),
      ).rejects.toThrow("Loading Summary not found.");
    });
  });

  // ============================================
  // UPDATE
  // ============================================

  describe("updateLoadingSummaryService", () => {
    it("updates a draft loading summary", async () => {
      const updatedSummary = {
        ...mockDraftSummary,
        remarks: "Updated loading summary",
      };

      vi.mocked(getLoadingSummaryById).mockResolvedValue(
        mockDraftSummary as never
      );

      vi.mocked(updateLoadingSummary).mockResolvedValue(
        updatedSummary as never,
      );

      const result = await updateLoadingSummaryService(
        loadingSummaryId,
        updateInput,
      );

      expect(result).toEqual(updatedSummary);

      expect(getLoadingSummaryById).toHaveBeenCalledWith(
        loadingSummaryId,
      );

      expect(updateLoadingSummary).toHaveBeenCalledWith(
        loadingSummaryId,
        updateInput,
      );
    });

    it("throws when loading summary does not exist", async () => {
      vi.mocked(getLoadingSummaryById).mockResolvedValue(null);

      await expect(
        updateLoadingSummaryService(
          loadingSummaryId,
          updateInput,
        ),
      ).rejects.toThrow("Loading Summary not found.");

      expect(updateLoadingSummary).not.toHaveBeenCalled();
    });

    it("rejects updating a posted loading summary", async () => {
      vi.mocked(getLoadingSummaryById).mockResolvedValue(
        mockPostedSummary as never,
      );

      await expect(
        updateLoadingSummaryService(
          loadingSummaryId,
          updateInput,
        ),
      ).rejects.toThrow(
        "Only draft Loading Summaries can be updated.",
      );

      expect(updateLoadingSummary).not.toHaveBeenCalled();
    });

    it("propagates repository update errors", async () => {
      vi.mocked(getLoadingSummaryById).mockResolvedValue(
        mockDraftSummary as never
      );

      vi.mocked(updateLoadingSummary).mockRejectedValue(
        new Error("Update failed."),
      );

      await expect(
        updateLoadingSummaryService(
          loadingSummaryId,
          updateInput,
        ),
      ).rejects.toThrow("Update failed.");
    });
  });

  // ============================================
  // OPTIONS
  // ============================================

  describe("getLoadingSummaryOptionsService", () => {
    it("returns loading summary options", async () => {
      const mockOptions = {
        salesReps: [
          {
            id: salesRepId,
            repName: "Sales Rep 01",
          },
        ],
        products: [
          {
            id: "550e8400-e29b-41d4-a716-446655440004",
            productName: "Test Product",
            sku: "TEST-001",
            baseUnit: "Packet",
            caseName: "Box",
            unitsPerCase: "10",
            sellingPrice: "100",
          },
        ],
      };

      vi.mocked(getLoadingSummaryOptions).mockResolvedValue(
        mockOptions as Awaited<
          ReturnType<typeof getLoadingSummaryOptions>
        >,
      );

      const result = await getLoadingSummaryOptionsService();

      expect(result).toEqual(mockOptions);
    });

    it("propagates repository errors", async () => {
      vi.mocked(getLoadingSummaryOptions).mockRejectedValue(
        new Error("Options loading failed."),
      );

      await expect(
        getLoadingSummaryOptionsService(),
      ).rejects.toThrow("Options loading failed.");
    });
  });

  // ============================================
  // SUMMARY
  // ============================================

  describe("getLoadingSummarySummaryService", () => {
    it("returns loading summary dashboard data", async () => {
      const mockSummary = {
        totalSummaries: 5,
        totalSalesAmount: "50000",
        totalReturnAmount: "5000",
        netSalesAmount: "45000",
        draftSummaries: 2,
        postedSummaries: 3,
      };

      vi.mocked(getLoadingSummarySummary).mockResolvedValue(
        mockSummary as Awaited<
          ReturnType<typeof getLoadingSummarySummary>
        >,
      );

      const result = await getLoadingSummarySummaryService("allTime")

      expect(result).toEqual(mockSummary);
    });

    it("propagates repository errors", async () => {
      vi.mocked(getLoadingSummarySummary).mockRejectedValue(
        new Error("Summary loading failed."),
      );

      await expect(
        getLoadingSummarySummaryService("allTime")
      ).rejects.toThrow("Summary loading failed.");
    });
  });

  // ============================================
  // POST
  // ============================================

  describe("postLoadingSummaryService", () => {
    it("posts a loading summary", async () => {
      vi.mocked(postLoadingSummary).mockResolvedValue(
        mockPostedSummary as never
      );

      const result = await postLoadingSummaryService(
        loadingSummaryId,
        userId,
      );

      expect(result).toEqual(mockPostedSummary);

      expect(postLoadingSummary).toHaveBeenCalledWith(
        loadingSummaryId,
        userId,
      );
    });

    it("propagates repository posting errors", async () => {
      vi.mocked(postLoadingSummary).mockRejectedValue(
        new Error("Loading Summary posting failed."),
      );

      await expect(
        postLoadingSummaryService(
          loadingSummaryId,
          userId,
        ),
      ).rejects.toThrow("Loading Summary posting failed.");
    });
  });
});
