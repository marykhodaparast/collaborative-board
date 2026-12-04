require "test_helper"

class DrawingsControllerTest < ActionDispatch::IntegrationTest
  self.fixture_table_names = []

  setup do
    @board = Board.create!(title: "Drawing Test Board")
    @page = @board.pages.create!(name: "Page 1", position: 1)
    @drawing_url = board_page_drawings_url(@board, @page)
  end

  def valid_drawing_params
    {
      drawing: {
        tool: "pen",
        color: "#6658e8",
        stroke_width: 4,
        points: [
          { x: 100, y: 100 },
          { x: 150, y: 150 }
        ]
      }
    }
  end

  test "should reject drawing without nickname" do
    assert_no_difference("Drawing.count") do
      post @drawing_url, params: valid_drawing_params
    end

    assert_response :unauthorized
  end

  test "should create drawing with valid nickname" do
    post board_nickname_url(@board), params: {
      nickname: "Alex"
    }

    post @drawing_url, params: valid_drawing_params, as: :json

    assert_response :created, response.body
    assert_equal 1, Drawing.count

    drawing = Drawing.order(:id).last

    assert_equal "Alex", drawing.nickname
    assert_equal "pen", drawing.tool
    assert_equal "#6658e8", drawing.color
  end

  test "should reject drawing for a page belonging to another board" do
    post board_nickname_url(@board), params: {
      nickname: "Alex"
    }

    another_board = Board.create!(title: "Another Board")
    another_page = another_board.pages.create!(
      name: "Page 1",
      position: 1
    )

    assert_no_difference("Drawing.count") do
      post board_page_drawings_url(@board, another_page),
           params: valid_drawing_params
    end

    assert_response :not_found
  end
  test "should create rectangle and circle drawings" do
  post board_nickname_url(@board), params: {
    nickname: "Alex"
  }

  %w[rectangle circle].each do |tool|
    drawing_params = valid_drawing_params
    drawing_params[:drawing][:tool] = tool

    assert_difference("Drawing.count", 1) do
      post @drawing_url, params: drawing_params, as: :json
    end

    assert_response :created, "#{tool}: #{response.body}"

    drawing = Drawing.order(:id).last
    assert_equal tool, drawing.tool
  end
end
test "should create text drawing" do
  post board_nickname_url(@board), params: {
    nickname: "Alex"
  }

  drawing_params = valid_drawing_params
  drawing_params[:drawing][:tool] = "text"
  drawing_params[:drawing][:points] = [
    { x: 100, y: 100 }
  ]
  drawing_params[:drawing][:text] = "Hello Canvasly"

  assert_difference("Drawing.count", 1) do
    post @drawing_url, params: drawing_params, as: :json
  end

  assert_response :created, response.body

  drawing = Drawing.order(:id).last

  assert_equal "text", drawing.tool
  assert_equal "Hello Canvasly", JSON.parse(drawing.data)["text"]
end

test "should reject text drawing without text" do
  post board_nickname_url(@board), params: {
    nickname: "Alex"
  }

  drawing_params = valid_drawing_params
  drawing_params[:drawing][:tool] = "text"
  drawing_params[:drawing][:points] = [
    { x: 100, y: 100 }
  ]
  drawing_params[:drawing][:text] = ""

  assert_no_difference("Drawing.count") do
    post @drawing_url, params: drawing_params, as: :json
  end

  assert_response :unprocessable_entity
end
test "should reject drawing with invalid tool" do
    post board_nickname_url(@board), params: {
      nickname: "Alex"
    }

    invalid_params = valid_drawing_params
    invalid_params[:drawing][:tool] = "spray"

    assert_no_difference("Drawing.count") do
      post @drawing_url, params: invalid_params, as: :json
    end

    assert_response :unprocessable_entity
end
end
