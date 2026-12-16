import React from "react";
import {
  Box,
  Button,
  Grid,
  IconButton,
  Typography,
  Chip,
  Stack,
  TextField,
  InputAdornment,
  Paper,
  CircularProgress,
  ToggleButtonGroup,
  ToggleButton,
  Tooltip,
  useTheme,
} from "@mui/material";
import {
  Search,
  Clear,
  GridView,
  ViewList,
  QrCodeScanner,
} from "@mui/icons-material";

const ProductFilters = ({
  searchQuery,
  onSearchChange,
  onClearSearch,
  categoryFilter,
  onCategoryChange,
  categories,
  sortBy,
  onSortChange,
  sortOrder,
  onSortOrderToggle,
  totalCount,
  debouncedSearchQuery,
  isLoading,
  currentPage,
  onClearFilters,
  viewMode = "grid",
  onViewModeChange,
  onOpenScanner,
}) => {
  const theme = useTheme();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        mb: 3,
        borderRadius: 3,
        border: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Grid container spacing={2} alignItems="center" justifyContent="space-between">
        <Grid size={{ xs: 12, md: 5 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by product name, SKU, or barcode..."
            value={searchQuery}
            onChange={onSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  {searchQuery && (
                    <IconButton onClick={onClearSearch} size="small">
                      <Clear fontSize="small" />
                    </IconButton>
                  )}
                  {onOpenScanner && (
                    <Tooltip title="Scan barcode with camera or scanner">
                      <IconButton onClick={onOpenScanner} size="small" color="primary">
                        <QrCodeScanner fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
          <TextField
            select
            label="Category"
            value={categoryFilter}
            onChange={onCategoryChange}
            fullWidth
            size="small"
            SelectProps={{ native: true }}
          >
            <option value="all">All Categories</option>
            {categories?.map((category) => (
              <option key={category?.id} value={category?.id}>
                {category?.name}
              </option>
            ))}
          </TextField>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <TextField
            select
            label="Sort By"
            value={sortBy}
            onChange={onSortChange}
            fullWidth
            size="small"
            SelectProps={{ native: true }}
          >
            <option value="name">Name</option>
            <option value="selling_price">Price (MMK)</option>
            <option value="stock_quantity">Stock Level</option>
            <option value="created_at">Date Created</option>
          </TextField>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 1.25 }}>
          <Button
            variant="outlined"
            onClick={onSortOrderToggle}
            fullWidth
            sx={{ height: 40, borderColor: "divider" }}
          >
            {sortOrder === "asc" ? "A–Z" : "Z–A"}
          </Button>
        </Grid>

        <Grid size={{ xs: 6, sm: 4, md: 1.25 }}>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(_, newView) => {
              if (newView !== null) onViewModeChange(newView);
            }}
            fullWidth
            size="small"
            sx={{
              height: 40,
              "& .MuiToggleButton-root": {
                borderColor: "divider",
                "&.Mui-selected": {
                  bgcolor: "primary.main",
                  color: "white",
                  "&:hover": { bgcolor: "primary.dark" },
                },
              },
            }}
          >
            <ToggleButton value="grid" aria-label="grid view">
              <GridView fontSize="small" />
            </ToggleButton>
            <ToggleButton value="table" aria-label="table view">
              <ViewList fontSize="small" />
            </ToggleButton>
          </ToggleButtonGroup>
        </Grid>
      </Grid>

      <Box mt={1.5} display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
        <Typography variant="caption" color="text.secondary">
          {isLoading && currentPage > 1 ? <CircularProgress size={14} sx={{ mr: 1 }} /> : null}
          {totalCount > 0 && `${totalCount.toLocaleString()} items`}
          {debouncedSearchQuery && ` matching "${debouncedSearchQuery}"`}
        </Typography>

        {(debouncedSearchQuery || categoryFilter !== "all") && (
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            {debouncedSearchQuery && (
              <Chip
                label={`Search: ${debouncedSearchQuery}`}
                onDelete={onClearSearch}
                size="small"
                color="primary"
                variant="outlined"
              />
            )}
            {categoryFilter !== "all" && (
              <Chip
                label={`Category ID: ${categoryFilter}`}
                onDelete={() => onCategoryChange({ target: { value: "all" } })}
                size="small"
                color="primary"
                variant="outlined"
              />
            )}
            <Button size="small" onClick={onClearFilters}>
              Clear filters
            </Button>
          </Stack>
        )}
      </Box>
    </Paper>
  );
};

export default ProductFilters;
