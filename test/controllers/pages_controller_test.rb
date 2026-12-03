require "test_helper"

class PagesControllerTest < ActionDispatch::IntegrationTest
  self.fixture_table_names = []
  setup do
    @board = Board.create!(title: "Pages Test Board")

    @first_page = @board.pages.create!(
      name: "Page 1",
      position: 1
    )
  end

  test "should create a new page" do
    assert_difference("Page.count", 1) do
      post board_pages_url(@board)
    end

    created_page = @board.pages.order(:position).last

    assert_equal "Page 2", created_page.name
    assert_equal 2, created_page.position

    assert_redirected_to board_url(@board, page_id: created_page.id)
  end

  test "should destroy a page when another page exists" do
    second_page = @board.pages.create!(
      name: "Page 2",
      position: 2
    )

    assert_difference("Page.count", -1) do
      delete board_page_url(@board, second_page)
    end

    assert_redirected_to board_url(@board)
    assert_not Page.exists?(second_page.id)
    assert Page.exists?(@first_page.id)
  end

  test "should not destroy the last page" do
    assert_no_difference("Page.count") do
      delete board_page_url(@board, @first_page)
    end

    assert_redirected_to board_url(@board)
    assert Page.exists?(@first_page.id)
  end
end

